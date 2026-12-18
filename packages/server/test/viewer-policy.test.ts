import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { type Auth, type BoardConfig, viewerApproval } from '@ze-great-dashboard/shared'
import { afterEach, describe, expect, test, vi } from 'vitest'
import * as credentials from '../src/credentials.ts'
import { startHostedDeployments } from '../src/hosted-deployments.ts'
import { startup } from '../src/startup.ts'

const provider = { issuer: 'https://issuer.test', audience: 'private-api', client_id: 'spa' }
const subjects: Auth = { ...provider, allow: { subjects: ['one', 'two'] } }
const claim = {
  mode: 'claim',
  claim: 'teams',
  values: ['engineering', 'support'],
  match: 'any',
} as const
const claimed: Auth = { ...provider, authorization: { ...claim, values: [...claim.values] } }

function privateBoard(auth: Auth | undefined): BoardConfig {
  return {
    auth,
    sources: { ci: { type: 'github-actions', repo: 'team/private', token_env: 'CI_TOKEN' } },
    boards: {
      ops: { panels: [{ id: 'ci', type: 'pipeline-status', source: 'ci', pipeline: '123' }] },
    },
  }
}

function deployment(auth: Auth | undefined, approval?: string) {
  const board = privateBoard(auth)
  const env: NodeJS.ProcessEnv = {
    HOST: '0.0.0.0',
    ASSET_PATH: 'https://assets.test',
    BOARD_CONFIG_URL: 'https://board.test',
    ENABLE_PRERELEASE_FEATURES: 'true',
    APPROVED_VIEWER_POLICY: approval,
    ALLOW_UNPROTECTED_DASHBOARD: 'true',
  }
  const fetcher = vi.fn<typeof fetch>(async (url) => {
    if (String(url) === env.BOARD_CONFIG_URL)
      return new Response(
        '# yaml-language-server: $schema=https://assets.test/board-config.schema.json\n' +
          JSON.stringify(board),
      )
    if (String(url).endsWith('/index.html')) return new Response('<html><head></head></html>')
    return Response.json({ issuer: auth?.issuer, jwks_uri: 'https://issuer.test/keys' })
  })
  const resolve = vi.spyOn(credentials, 'createCredentialResolver')
  const bearer = vi.fn(() => undefined)
  Object.defineProperty(env, 'WIDGET_BEARERS', { get: bearer })
  return { env, fetcher, logger: { log: vi.fn() }, resolve, bearer, board }
}

async function refusal(input: ReturnType<typeof deployment>) {
  try {
    await startup(input)
  } catch (error) {
    return error
  }
  throw new Error('Unapproved credentials admitted')
}

describe('viewer approval before credential resolution', () => {
  afterEach(() => vi.restoreAllMocks())
  const changes: [string, Auth, Auth | undefined][] = [
    ['issuer', subjects, { ...subjects, issuer: 'https://other.test' }],
    ['audience', subjects, { ...subjects, audience: 'different' }],
    ['authorization mode', subjects, { ...provider, authorization: { mode: 'authenticated' } }],
    ['narrower subject list', subjects, { ...provider, allow: { subjects: ['one'] } }],
    [
      'broader subject list',
      subjects,
      { ...provider, allow: { subjects: ['one', 'two', 'three'] } },
    ],
    [
      'claim key',
      claimed,
      { ...provider, authorization: { ...claim, values: [...claim.values], claim: 'roles' } },
    ],
    ['claim values', claimed, { ...provider, authorization: { ...claim, values: ['support'] } }],
    [
      'match rule',
      claimed,
      { ...provider, authorization: { ...claim, values: [...claim.values], match: 'all' } },
    ],
    ['removed authentication', subjects, undefined],
  ]
  for (const [name, approved, actual] of changes)
    test(
      name,
      mint({
        setup: () => deployment(actual, viewerApproval(approved).approval),
        exercise: refusal,
        verify: (error, { resolve, bearer, fetcher, logger }) => {
          expect(error).toMatchObject({
            message: expect.stringContaining('APPROVED_VIEWER_POLICY'),
          })
          expect(resolve).not.toHaveBeenCalled()
          expect(bearer).not.toHaveBeenCalled()
          expect(fetcher).toHaveBeenCalledTimes(1)
          expect(JSON.stringify(logger.log.mock.calls)).not.toMatch(
            /private-api|issuer.test|engineering|sha256/,
          )
        },
      }),
    )
  test(
    'warning suppression cannot approve public access',
    mint({
      setup: () => deployment(undefined),
      exercise: refusal,
      verify: (error) =>
        expect(error).toMatchObject({ message: expect.stringContaining('APPROVED_VIEWER_POLICY') }),
    }),
  )
  test(
    'local delegated Entra access requires approval',
    mint({
      setup: () => {
        const input = deployment(undefined)
        input.env.HOST = 'localhost'
        input.board.boards = {
          ops: { panels: [{ id: 'ci', type: 'pipeline-status', source: 'ci', pipeline: 123 }] },
        }
        input.board.sources = {
          ci: {
            type: 'azure-devops',
            organization: 'private',
            project: 'app',
            entra_token_file_env: 'TOKEN_FILE',
          },
        }
        return input
      },
      exercise: refusal,
      verify: (error) =>
        expect(error).toMatchObject({ message: expect.stringContaining('APPROVED_VIEWER_POLICY') }),
    }),
  )
  test(
    'widget grants alone require approval before bearer lookup',
    mint({
      setup: () => {
        const input = deployment(undefined)
        input.env.WIDGET_GRANTS = JSON.stringify([
          {
            integrity: `sha256-${'A'.repeat(43)}=`,
            endpoint: 'https://incidents.test/graphql',
            resource: 'team',
            credential: 'feed',
          },
        ])
        input.board.sources = {}
        input.board.boards = { ops: { panels: [{ id: 'demo', type: 'pipeline-animation-demo' }] } }
        return input
      },
      exercise: refusal,
      verify: (error, { bearer }) => {
        expect(error).toMatchObject({ message: expect.stringContaining('APPROVED_VIEWER_POLICY') })
        expect(bearer).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'supported mode refuses the prerelease setting',
    mint({
      setup: () => {
        const input = deployment(undefined, 'public')
        input.env.ENABLE_PRERELEASE_FEATURES = 'false'
        return input
      },
      exercise: refusal,
      verify: (error) =>
        expect(error).toMatchObject({
          message: expect.stringContaining('ENABLE_PRERELEASE_FEATURES=true'),
        }),
    }),
  )
  const accepted: [string, Auth | undefined, string][] = [
    ['explicit public', undefined, 'public'],
    [
      'equivalent legacy subjects',
      {
        ...provider,
        issuer: `${provider.issuer}/`,
        client_id: 'other',
        authorization: { mode: 'subjects', subjects: ['two', 'one', 'two'] },
      },
      viewerApproval(subjects).approval,
    ],
    [
      'equivalent claim set',
      { ...provider, authorization: { ...claim, values: ['support', 'engineering', 'support'] } },
      viewerApproval(claimed).approval,
    ],
  ]
  for (const [name, auth, approval] of accepted)
    test(
      name,
      mint({
        setup: () => deployment(auth, approval),
        exercise: (input) => startup(input),
        verify: ({ config }, { resolve }) => {
          expect(config.board).toBe('ops')
          expect(resolve).toHaveBeenCalledOnce()
        },
      }),
    )
})

describe('hosted viewer approvals', () => {
  afterEach(() => vi.unstubAllGlobals())
  test(
    'a hostname cannot inherit process approval',
    mint({
      setup: async ({ scope }) => {
        const directory = await scope.using(
          'host settings',
          () => mkdtemp(join(tmpdir(), 'viewer-')),
          (path) => rm(path, { recursive: true }),
        )
        const file = join(directory, 'hosts.json')
        const settings = {
          ASSET_PATH: 'https://assets.test',
          BOARD_CONFIG_URL: 'https://board.test',
          ENABLE_PRERELEASE_FEATURES: 'true',
        }
        const restricted = {
          ...settings,
          BOARD_CONFIG_URL: 'https://board.test/private',
          APPROVED_VIEWER_POLICY: viewerApproval(subjects).approval,
        }
        const approved = { ...settings, APPROVED_VIEWER_POLICY: 'public' }
        vi.stubGlobal('fetch', async (url: string) => {
          if (url.endsWith('/index.html')) return new Response('<html><head></head></html>')
          if (url.startsWith(provider.issuer))
            return Response.json({ issuer: provider.issuer, jwks_uri: 'https://issuer.test/keys' })
          const board = privateBoard(url === restricted.BOARD_CONFIG_URL ? subjects : undefined)
          return new Response(
            '# yaml-language-server: $schema=https://assets.test/board-config.prerelease.schema.json\n' +
              JSON.stringify(board),
          )
        })
        const env = { APPROVED_VIEWER_POLICY: 'public' }
        await writeFile(file, JSON.stringify({ 'one.test': restricted, 'two.test': approved }))
        await startHostedDeployments(file, env)
        await writeFile(file, JSON.stringify({ 'one.test': restricted, 'two.test': settings }))
        return { file, env }
      },
      exercise: async ({ file, env }) => {
        try {
          await startHostedDeployments(file, env)
        } catch (error) {
          return error
        }
        throw new Error('Inherited approval')
      },
      verify: (error) =>
        expect(error).toMatchObject({ message: expect.stringContaining('APPROVED_VIEWER_POLICY') }),
    }),
  )
})
