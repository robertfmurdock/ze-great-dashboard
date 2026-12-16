import { readFile } from 'node:fs/promises'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { prereleaseBoards } from '@ze-great-dashboard/shared'
import { describe, expect, test, vi } from 'vitest'
import { createApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'

const widget = {
  url: 'https://example.org/widget.js',
  security_policy: {
    url: 'https://policy.example.org/widget.txt',
    integrity: `sha256-${'A'.repeat(43)}=`,
  },
  integrity: `sha256-${'A'.repeat(43)}=`,
}
const github = { type: 'github-actions', repo: 'example-org/example-repo' }
const build = { type: 'pipeline-status', source: 'ci', pipeline: 'main.yml' }
const sha = '0'.repeat(40)
const author = { name: 'Alex', email: 'private@example.org' }
const message =
  'Merge branch feature\n\nCo-authored-by: Body <body@example.org>\n\nCo-authored-by: Sam <one@example.org>\nReviewed-by: Review <r@example.org>\nco-AUTHORED-by: Jo <two@example.org>\nCo-authored-by: Sam <three@example.org>'

async function replay(commit: unknown) {
  const { body } = JSON.parse(
    await readFile(
      new URL(
        '../../../fixtures/github-actions/workflow-runs-pending-behind-in-progress.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  const [queued, , finished] = body.workflow_runs
  queued.head_commit = { id: sha, author: { name: 'Queued' }, message }
  finished.head_commit = commit
  finished.actor = { login: 'Actor' }
  body.workflow_runs = [queued, finished]
  const fetcher = vi.fn(async () =>
    Response.json(body, { headers: { 'cache-control': 'public, max-age=300' } }),
  )
  const app = createApp({
    config: loadConfig({ ASSET_PATH: 'https://example.org/assets' }),
    fetcher: fetcher as unknown as typeof fetch,
    boardConfig: prereleaseBoards.boardConfigSchema.parse({
      sources: { ci: github },
      boards: {
        team: {
          panels: [
            { ...build, id: 'enabled', contributors: true },
            { ...build, id: 'default' },
            { ...build, id: 'remote', widget },
          ],
        },
      },
    }),
  })
  return { app, fetcher }
}

describe('GitHub head commit disclosure', () => {
  test(
    'only the opted-in panel exposes ordered names from the started run, without caching',
    mint({
      setup: () => replay({ id: sha, author, committer: { name: 'Committer' }, message }),
      exercise: ({ app }) =>
        Promise.all([
          app.request('/api/panel/team/enabled?contributors=names'),
          app.request('/api/panel/team/default?contributors=names'),
          app.request('/api/panel/team/remote?contributors=names'),
          app.request('/api/panel/team/enabled'),
        ]),
      verify: async ([enabled, plain, remote, legacy], { fetcher }) => {
        const data = await enabled.json()
        expect(data.signal.contributors).toEqual({
          state: 'complete',
          author: author.name,
          coAuthors: ['Sam', 'Jo', 'Sam'],
        })
        expect(JSON.stringify(data)).not.toMatch(/@|Co-authored-by|Merge branch/i)
        expect(enabled.headers.get('cache-control')).toBe('no-store')
        for (const response of [plain, remote, legacy]) {
          const reading = await response.json()
          expect(reading.signal.status).toBe('passed')
          expect(reading.signal).not.toHaveProperty('contributors')
          expect(JSON.stringify(reading)).not.toMatch(/Alex|Sam|@/)
        }
        expect(fetcher).toHaveBeenCalledTimes(4)
      },
    }),
  )
  const unavailable = { state: 'unavailable' }
  const partial = { state: 'partial', author: author.name, coAuthors: [] }
  for (const [name, commit, expected] of [
    [
      'merge without trailers',
      { id: sha, author, message: 'Merge branch main' },
      { ...partial, state: 'complete' },
    ],
    ['missing identity', { author, message }, unavailable],
    ['other commit', { id: '1'.repeat(40), author, message }, unavailable],
    ['missing message', { id: sha, author }, partial],
    [
      'unsafe only name',
      { id: sha, author: { name: 'a@example.org' }, message: 'Build' },
      unavailable,
    ],
    [
      'control in author',
      { id: sha, author: { name: 'A\u202eB' }, message },
      { state: 'partial', coAuthors: ['Sam', 'Jo', 'Sam'] },
    ],
    [
      'multiple blank lines and a continued review trailer',
      {
        id: sha,
        author,
        message: 'Subject\n\n\nReview: accepted\n  with notes\nCo-authored-by: Jo <j@example.org>',
      },
      { state: 'complete', author: author.name, coAuthors: ['Jo'] },
    ],
    [
      'unsafe and valid credits together',
      {
        id: sha,
        author,
        message:
          'Subject\n\nCo-authored-by: evil@example.org <j@example.org>\nCo-authored-by: Jo <j@example.org>',
      },
      { ...partial, coAuthors: ['Jo'] },
    ],
    [
      'overlong name',
      { id: sha, author: { name: 'A'.repeat(101) }, message: 'Subject' },
      unavailable,
    ],
    ['broken co-author', { id: sha, author, message: 'Build\n\nCo-authored-by: Bad' }, partial],
    [
      'excess names',
      {
        id: sha,
        author,
        message: `Build\n\n${'Co-authored-by: Pat <p@example.org>\n'.repeat(17)}`,
      },
      { ...partial, coAuthors: Array(16).fill('Pat') },
    ],
  ] as const) {
    test(
      name,
      mint({
        setup: () => replay(commit),
        exercise: ({ app }) => app.request('/api/panel/team/enabled?contributors=names'),
        verify: async (response) => {
          const { signal } = await response.json()
          expect(signal.status).toBe('passed')
          expect(signal.contributors).toEqual(expected)
        },
      }),
    )
  }
})

describe('board consent for contributor names', () => {
  for (const [name, source, panel] of [
    ['whole-panel widget', github, { ...build, widget }],
    ['other panel', github, { type: 'http-value', url: 'https://example.org' }],
    [
      'other source',
      { type: 'azure-devops', organization: 'org', project: 'proj', token_env: 'TOKEN' },
      { ...build, pipeline: 1 },
    ],
  ] as const) {
    test(
      name,
      mint({
        setup: () => ({
          sources: { ci: source },
          boards: { team: { panels: [{ ...panel, id: 'build', contributors: true }] } },
        }),
        exercise: (config) => prereleaseBoards.boardConfigSchema.safeParse(config),
        verify: (result) =>
          expect(result.error?.issues.map((issue) => issue.path)).toEqual([
            ['boards', 'team', 'panels', 0, 'contributors'],
          ]),
      }),
    )
  }
})
