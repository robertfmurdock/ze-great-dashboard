import { readFile } from 'node:fs/promises'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { describe, expect, test, vi } from 'vitest'
import { normalizeGithubChecks, readGithubChecks } from '../src/adapters/github-checks.ts'
import { createGithubClient } from '../src/github-auth.ts'

describe('a bounded GitHub check read', () => {
  test(
    'rejects a ref instead of a full commit before making an upstream request',
    mint({
      setup: () => ({
        source: { type: 'github-actions', repo: 'example/project' } as const,
        commit: 'main',
        githubClient: createGithubClient({ get: () => undefined }),
        fetcher: vi.fn(async () => new Response()),
      }),
      exercise: async ({ source, commit, githubClient, fetcher }) => {
        try {
          await readGithubChecks({
            source,
            commit,
            githubClient,
            fetcher: fetcher as unknown as typeof fetch,
          })
        } catch (error) {
          return error
        }
        throw new Error('Expected the check read to reject')
      },
      verify: (error, { fetcher }) => {
        expect(error).toBeInstanceOf(Error)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'requests the selected commit once with the configured credential and latest filter',
    mint({
      setup: async () => {
        const body = JSON.parse(
          await readFile(
            new URL('../../../fixtures/github-checks/multiple-runs.json', import.meta.url),
            'utf8',
          ),
        )
        const source = {
          type: 'github-actions',
          repo: 'example/project',
          token_env: 'GITHUB_TOKEN',
        } as const
        const token = 'private-token'
        const githubClient = createGithubClient({ get: () => token })
        const fetcher = vi.fn(async () => Response.json(body))
        return {
          body,
          source,
          token,
          githubClient,
          fetcher,
          commit: body.check_runs[0].head_sha as string,
        }
      },
      exercise: ({ source, commit, githubClient, fetcher }) =>
        readGithubChecks({
          source,
          commit,
          githubClient,
          fetcher: fetcher as unknown as typeof fetch,
        }),
      verify: (result, { body, source, commit, token, fetcher }) => {
        expect(result.observation?.checks.map((check) => check.id)).toEqual(
          body.check_runs.map((check: { id: number }) => String(check.id)),
        )
        expect(fetcher).toHaveBeenCalledTimes(1)
        const [address, options] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
        const url = new URL(address)
        expect(url.origin).toBe('https://api.github.com')
        expect(url.pathname).toBe(`/repos/${source.repo}/commits/${commit}/check-runs`)
        expect(Object.fromEntries(url.searchParams)).toEqual({ filter: 'latest', per_page: '100' })
        expect(new Headers(options.headers).get('authorization')).toBe(`Bearer ${token}`)
      },
    }),
  )
  test(
    'rejects checks returned for a different commit',
    mint({
      setup: async () => {
        const body = JSON.parse(
          await readFile(
            new URL('../../../fixtures/github-checks/multiple-runs.json', import.meta.url),
            'utf8',
          ),
        )
        const source = { type: 'github-actions', repo: 'example/project' } as const
        return {
          source,
          commit: '2'.repeat(40),
          githubClient: createGithubClient({ get: () => undefined }),
          fetcher: vi.fn(async () => Response.json(body)),
        }
      },
      exercise: async ({ source, commit, githubClient, fetcher }) => {
        try {
          await readGithubChecks({
            source,
            commit,
            githubClient,
            fetcher: fetcher as unknown as typeof fetch,
          })
        } catch (error) {
          return error
        }
        throw new Error('Expected the check read to reject')
      },
      verify: (error, { fetcher }) => {
        expect(error).toBeInstanceOf(Error)
        expect((error as Error).message).toBe('GitHub returned checks for a different commit')
        expect(fetcher).toHaveBeenCalledTimes(1)
      },
    }),
  )
})

describe('GitHub check-run observations', () => {
  test(
    'links to GitHub when an external check details URL depends on a query string',
    mint({
      setup: async () => ({
        response: JSON.parse(
          await readFile(
            new URL('../../../fixtures/github-checks/active-external.json', import.meta.url),
            'utf8',
          ),
        ),
      }),
      exercise: ({ response }) => normalizeGithubChecks(response),
      verify: (result, { response }) => {
        expect(result.checks[0]?.detailsLink).toBe(response.check_runs[0].html_url)
        expect(result.checks[0]?.status).toBe(response.check_runs[0].status)
        expect(result.checks[0]?.provider?.slug).toBe(response.check_runs[0].app.slug)
      },
    }),
  )
  test(
    'preserves repeated executions and different providers on the same commit',
    mint({
      setup: async () => {
        const response = JSON.parse(
          await readFile(
            new URL('../../../fixtures/github-checks/multiple-runs.json', import.meta.url),
            'utf8',
          ),
        )
        return { response }
      },
      exercise: ({ response }) => normalizeGithubChecks(response),
      verify: (result, { response }) => {
        expect(result.moreRunsReported).toBe(false)
        expect(result.checks).toHaveLength(response.check_runs.length)
        expect(result.checks.map((check) => check.id)).toEqual(
          response.check_runs.map((check: { id: number }) => String(check.id)),
        )
        const releases = response.check_runs.filter(
          (check: { name: string }) => check.name === 'Release',
        )
        expect(releases).toHaveLength(2)
        expect(
          result.checks
            .filter((check) => check.name === 'Release')
            .map((check) => check.conclusion),
        ).toEqual(releases.map((check: { conclusion: string }) => check.conclusion))
        const external = response.check_runs.find(
          (check: { app: { slug: string } }) => check.app.slug === 'socket-security',
        )
        expect(result.checks.find((check) => check.id === String(external.id))).toMatchObject({
          commit: external.head_sha,
          provider: {
            id: String(external.app.id),
            slug: external.app.slug,
            name: external.app.name,
          },
          title: external.output.title,
          summary: external.output.summary,
          detailsLink: external.details_url,
        })
      },
    }),
  )
  test(
    'discloses a partial page and retains active and unknown evidence without unsafe links',
    mint({
      setup: () => ({
        response: {
          total_count: 2,
          check_runs: [
            {
              id: 1,
              name: 'Analysis',
              head_sha: 'abc',
              status: 'in_progress',
              conclusion: null,
              started_at: 'bad time',
              completed_at: null,
              details_url: 'javascript:alert(1)',
              app: null,
              output: { title: 'Working', summary: 'Analysing' },
            },
          ] as const,
        },
      }),
      exercise: ({ response }) => normalizeGithubChecks(response),
      verify: (result, { response }) => {
        const input = response.check_runs[0]
        expect(result.moreRunsReported).toBe(true)
        expect(result.checks).toEqual([
          {
            id: String(input.id),
            name: input.name,
            commit: input.head_sha,
            status: input.status,
            conclusion: input.conclusion,
            provider: null,
            title: input.output.title,
            summary: input.output.summary,
            startedAt: null,
            completedAt: null,
            detailsLink: null,
          },
        ])
      },
    }),
  )
})
