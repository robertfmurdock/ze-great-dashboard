import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { describe, expect, test } from 'vitest'
import { parse } from 'yaml'
import { prereleaseBoards, readWidgetManifest, supportedBoards } from '../../src/board-config.ts'

function releaseBoard() {
  return parse(readFileSync(new URL('../../../../boards/remote.yaml', import.meta.url), 'utf8'))
}

describe('widget configuration', () => {
  test(
    'the supported contract refuses the widget even on a loose panel',
    mint({
      setup: () => ({ board: releaseBoard() }),
      exercise: ({ board }) => supportedBoards.boardConfigSchema.safeParse(board),
      verify: (result) =>
        expect(result.error?.issues).toMatchObject([
          {
            path: ['boards', 'releases', 'panels', 0, 'widget'],
            message: expect.stringContaining('ENABLE_PRERELEASE_FEATURES=true'),
          },
        ]),
    }),
  )

  test(
    'prerelease accepts the reviewed module with a canonical extra origin',
    mint({
      setup: () => {
        const board = releaseBoard()
        board.boards.releases.panels[0].widget.connect = ['https://api.example.org']
        return { board }
      },
      exercise: ({ board }) => prereleaseBoards.boardConfigSchema.parse(board),
      verify: (result, { board }) => expect(result.boards).toEqual(board.boards),
    }),
  )

  test(
    'requires a policy for a module-only board',
    mint({
      setup: () => {
        const board = releaseBoard()
        delete board.boards.releases.panels[0].widget.security_policy
        return { board }
      },
      exercise: ({ board }) => prereleaseBoards.boardConfigSchema.safeParse(board),
      verify: (result) => expect(result.error?.issues[0]?.message).toContain('Add security_policy'),
    }),
  )

  for (const [name, field, value] of [
    [
      'a policy with extra permissions',
      'security_policy',
      { ...releaseBoard().boards.releases.panels[0].widget.security_policy, connect: [] },
    ],
    ['a push module query', 'url', `${releaseBoard().boards.releases.panels[0].widget.url}?v=1`],
    ['an insecure module', 'url', 'http://widgets.example.org/release.mjs'],
    ['credentials in the module URL', 'url', 'https://user:pass@widgets.example.org/release.mjs'],
    ['a malformed digest', 'integrity', 'sha256-invalid'],
    ['a wildcard origin', 'connect', ['https://*.example.org']],
    ['a path in an origin', 'connect', ['https://api.example.org/path']],
    [
      'multiple origins in one entry',
      'connect',
      ['https://api.example.org https://other.example.org'],
    ],
  ] as const) {
    test(
      `prerelease rejects ${name}`,
      mint({
        setup: () => {
          const board = releaseBoard()
          board.boards.releases.panels[0].widget[field] = value
          return { board }
        },
        exercise: ({ board }) => prereleaseBoards.boardConfigSchema.safeParse(board),
        verify: (result) =>
          expect(result.error?.issues[0]?.path.slice(0, 6)).toEqual([
            'boards',
            'releases',
            'panels',
            0,
            'widget',
            field,
          ]),
      }),
    )
  }
})

describe('display-only pages', () => {
  function weather() {
    return parse(readFileSync(new URL('../../../../boards/weather.yaml', import.meta.url), 'utf8'))
  }
  test(
    'requires preview even on loose panels',
    mint({
      setup: weather,
      exercise: (board) => supportedBoards.boardConfigSchema.safeParse(board),
      verify: (result) =>
        expect(result.error?.issues[0]?.message).toContain('ENABLE_PRERELEASE_FEATURES=true'),
    }),
  )
  test(
    'accepts the display URL without a manifest',
    mint({
      setup: weather,
      exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
      verify: (result) => expect(result.success).toBe(true),
    }),
  )
  for (const extra of [
    {
      approval: {
        display_only: true,
        url: 'https://weather.example.org/weather.html',
        policy_url: 'https://weather.example.org/weather.txt',
      },
    },
    { integrity: 'sha256-5JH+w46aFJ2yAT3NmYfLleDTpXdcq/4j0BZsd5TZF0Q=' },
    { policy_url: 'https://weather.example.org/other' },
    { resource: 'checkout' },
    { endpoint: 'https://api.example.org/data' },
  ])
    test(
      `rejects board-supplied ${Object.keys(extra)[0]}`,
      mint({
        setup: () => {
          const board = weather()
          Object.assign(board.boards.lobby.panels[0].page, extra)
          return board
        },
        exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
        verify: (result) =>
          expect(result.error?.issues[0]).toMatchObject({ keys: Object.keys(extra) }),
      }),
    )
})

describe('request widget configuration', () => {
  const pin = (body: string) => `sha256-${createHash('sha256').update(body).digest('base64')}`
  const pages = new URL('../../../../examples/widgets/pages/', import.meta.url)
  function pageBoard() {
    return parse(
      readFileSync(new URL('../../../../boards/publisher-page.yaml', import.meta.url), 'utf8'),
    )
  }
  test(
    'a board author cannot supply the server mount approval',
    mint({
      setup: () => {
        const board = pageBoard()
        board.boards.requests.panels[0].request_widget.pageApproved = true
        return board
      },
      exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
      verify: (result) =>
        expect(result.error?.issues).toMatchObject([
          {
            path: ['boards', 'requests', 'panels', 0, 'request_widget'],
            keys: ['pageApproved'],
          },
        ]),
    }),
  )
  test(
    'the page example pins the supplied HTML and author policy',
    mint({
      setup: () => {
        return {
          manifest: pageBoard().boards.requests.panels[0].request_widget.manifest,
          html: readFileSync(new URL('v2.html', pages), 'utf8'),
          policy: readFileSync(new URL('policy.txt', pages), 'utf8'),
        }
      },
      exercise: ({ manifest }) => readWidgetManifest(manifest),
      verify: (release, { html, policy }) => {
        expect(release?.widget).toMatchObject({
          mode: 'page',
          integrity: pin(html),
          security_policy: { integrity: pin(policy) },
        })
      },
    }),
  )

  const entryUrl = 'https://widgets.example.org/feed.js?k=b&k=a%2Fb'
  const runtime = {
    name: '@team/runtime/client',
    url: 'https://widgets.example.org/runtime.js',
    integrity: pin('runtime'),
  }
  const dependency = {
    name: 'react/jsx-runtime',
    url: 'https://widgets.example.org/lib.js?v=1',
    integrity: pin('lib'),
  }

  function manifest(
    imports: { url: string; integrity: string; name?: string }[] = [runtime, dependency],
  ) {
    return {
      disclosure: 'full-json',
      widget: {
        url: entryUrl,
        integrity: pin('entry'),
        security_policy: { url: 'https://widgets.example.org/feed.txt', integrity: pin('policy') },
        imports,
      },
    }
  }
  function requestBoard(input = manifest(), endpoint = 'https://api.example.org/graphql') {
    const text = JSON.stringify(input)
    const request_widget = { endpoint, resource: 'checkout', manifest: text, integrity: pin(text) }
    return { boards: { ops: { panels: [{ id: 'feed', type: 'widget-request', request_widget }] } } }
  }

  test(
    'only prerelease boards accept package imports with exact public queries',
    mint({
      setup: () => requestBoard(),
      exercise: (board) =>
        [supportedBoards, prereleaseBoards].map(
          ({ boardConfigSchema }) => boardConfigSchema.safeParse(board).success,
        ),
      verify: (outcomes) => expect(outcomes).toEqual([false, true]),
    }),
  )
  test(
    'refuses a query on the endpoint',
    mint({
      setup: () => requestBoard(manifest(), 'https://api.example.org/graphql?v=1'),
      exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
      verify: (result) => expect(result.error?.issues[0]?.path.at(-1)).toBe('endpoint'),
    }),
  )

  test(
    'refuses a query on the policy',
    mint({
      setup: () => {
        const input = manifest()
        input.widget.security_policy.url += '?v=1'
        return requestBoard(input)
      },
      exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
      verify: (result) => expect(result.error?.issues[0]?.path.at(-1)).toBe('manifest'),
    }),
  )

  for (const [label, publishers, accepted] of [
    ['accepts 45 dependencies on the entry origin', 0, true],
    ['accepts 17 script origins including the entry', 16, true],
    ['refuses an eighteenth script origin including the entry', 17, false],
  ] as const)
    test(
      label,
      mint({
        setup: () => {
          const imports = Array.from({ length: 45 }, (_, i) => ({
            url: `https://${i < publishers ? i : 'widgets'}.example.org/module-${i}.js`,
            integrity: pin(String(i)),
          }))
          const input = manifest(imports)
          input.widget.security_policy.url = 'https://policy.example.org/feed.txt'
          return requestBoard(input)
        },
        exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
        verify: (result) => expect(result.success).toBe(accepted),
      }),
    )

  for (const [bytes, accepted] of [
    [65536, true],
    [65537, false],
  ] as const)
    test(
      `manifest of ${bytes} UTF-8 bytes is ${accepted ? 'accepted' : 'refused'}`,
      mint({
        setup: () => {
          const text = JSON.stringify({
            ...manifest(),
            images: { origins: ['https://images.example.org'], reason: 'Café photos' },
          })
          return text + ' '.repeat(bytes - Buffer.byteLength(text))
        },
        exercise: (text) => readWidgetManifest(text),
        verify: (result) => expect(Boolean(result)).toBe(accepted),
      }),
    )

  for (const [name, extra] of [
    ['fragment', { url: 'https://widgets.example.org/lib.js?v=1#part' }],
    ['credentials', { url: 'https://user@widgets.example.org/lib.js?v=1' }],
    ['noncanonical path', { url: 'https://widgets.example.org/a/../lib.js?v=1' }],
    ['duplicate import name', { name: runtime.name }],
    ['duplicate module URL', { url: runtime.url }],
    ['entry alias', { url: entryUrl }],
    ['obsolete lazy flag', { lazy: true }],
    ['absolute URL', { name: 'https://widgets.example.org/lib.js' }],
    ['URL scheme', { name: 'data:text/javascript,export' }],
    ['absolute path', { name: '/other' }],
    ['prefix mapping', { name: '@team/runtime/' }],
    ['empty segment', { name: 'react//client' }],
    ['parent segment', { name: 'react/../client' }],
    ['scope alone', { name: '@team' }],
    ['relative specifier', { name: './other' }],
  ] as const)
    test(
      `refuses ${name}`,
      mint({
        setup: () => JSON.stringify(manifest([runtime, { ...dependency, ...extra }])),
        exercise: (text) => readWidgetManifest(text),
        verify: (result) => expect(result).toBeUndefined(),
      }),
    )
})

describe('head commit slot', () => {
  function example() {
    return parse(
      readFileSync(new URL('../../../../boards/contributors.yaml', import.meta.url), 'utf8'),
    )
  }
  test(
    'accepts both grants in preview',
    mint({
      setup: example,
      exercise: (board) => prereleaseBoards.boardConfigSchema.parse(board),
      verify: (result, board) => expect(result.boards).toEqual(board.boards),
    }),
  )
  for (const [name, contract, change, slotChange] of [
    ['default mode', supportedBoards, {}, {}],
    ['missing name consent', prereleaseBoards, { contributors: false }, {}],
    ['extra origins', prereleaseBoards, {}, { connect: ['https://example.org'] }],
    ['extra configuration', prereleaseBoards, {}, { config: {} }],
  ] as const) {
    test(
      `refuses ${name}`,
      mint({
        setup: () => {
          const board = example()
          const panel = board.boards.builds.panels[0]
          Object.assign(panel, change)
          Object.assign(panel.contributors_widget, slotChange)
          return board
        },
        exercise: (board) => contract.boardConfigSchema.safeParse(board),
        verify: (result) => expect(result.error?.issues[0]?.path).toContain('contributors_widget'),
      }),
    )
  }
})

describe('pipeline detail widgets', () => {
  function detailBoard(reading: string | readonly string[]) {
    const config = parse(
      readFileSync(new URL('../../../../boards/check-progress.yaml', import.meta.url), 'utf8'),
    )
    const panel = config.boards.builds.panels[0]
    panel.detail_widget.reading = reading
    if (reading === 'contributors' || (Array.isArray(reading) && reading.includes('author')))
      panel.contributors = true
    if (Array.isArray(reading)) delete panel.github_checks
    return { config, panel }
  }
  for (const reading of [
    'contributors',
    'check-progress',
    ['headSha'],
    ['headSha', 'author', 'coAuthors'],
  ]) {
    test(
      `preview admits ${reading}`,
      mint({
        setup: () => detailBoard(reading),
        exercise: ({ config }) => prereleaseBoards.boardConfigSchema.parse(config),
        verify: (result, { config }) => expect(result.boards).toEqual(config.boards),
      }),
    )
  }
  const counts = 'check-progress'
  for (const [scenario, contract, options, field, hint] of [
    [
      'placement outside preview',
      supportedBoards,
      { detail_placement: 'beside-status' },
      'detail_placement',
      'ENABLE_PRERELEASE_FEATURES=true',
    ],
    [
      'status disclosure outside preview',
      supportedBoards,
      { contributor_display: 'status' },
      'contributor_display',
      'ENABLE_PRERELEASE_FEATURES=true',
    ],
    [
      'placement without a block',
      prereleaseBoards,
      { detail_placement: 'beside-status' },
      'detail_placement',
      'configure a build detail widget',
    ],
    [
      'status disclosure without collection',
      prereleaseBoards,
      { contributor_display: 'status', contributors: false },
      'contributor_display',
      'enable contributors',
    ],
  ] as const)
    test(
      `refuses ${scenario}`,
      mint({
        setup: () => {
          const { config, panel } = detailBoard('contributors')
          delete panel.detail_widget
          Object.assign(panel, options)
          return config
        },
        exercise: (config) => contract.boardConfigSchema.safeParse(config),
        verify: (result) =>
          expect(result.error?.issues).toMatchObject([
            {
              path: ['boards', 'builds', 'panels', 0, field],
              message: expect.stringContaining(hint),
            },
          ]),
      }),
    )
  test(
    'a SHA-only reading must belong to a GitHub Actions build',
    mint({
      setup: () => {
        const { config } = detailBoard(['headSha'])
        config.sources.github = {
          type: 'azure-devops',
          organization: 'team',
          project: 'app',
          entra_token_file_env: 'ENTRA',
        }
        return config
      },
      exercise: (config) => prereleaseBoards.boardConfigSchema.safeParse(config),
      verify: (result) =>
        expect(result.error?.issues).toContainEqual(
          expect.objectContaining({
            path: ['boards', 'builds', 'panels', 0, 'detail_widget'],
            message: expect.stringContaining('github-actions'),
          }),
        ),
    }),
  )
  const names = 'contributors'
  const widget = detailBoard(counts).panel.detail_widget.module
  for (const [label, contract, reading, change, detail, module] of [
    ['disabled', supportedBoards, counts],
    ['missing selection', prereleaseBoards, counts, { github_checks: undefined }],
    ['unknown projection', prereleaseBoards, counts, {}, { reading: 'everything' }],
    ['missing name consent', prereleaseBoards, names, { contributors: false }],
    [
      'SHA and names without consent',
      prereleaseBoards,
      ['headSha', 'author', 'coAuthors'],
      { contributors: false },
    ],
    ['SHA outside preview', supportedBoards, ['headSha']],
    ['a second slot', prereleaseBoards, names, { contributors_widget: widget }],
    ['a whole renderer', prereleaseBoards, counts, { widget }],
    ['a request', prereleaseBoards, counts, {}, { request: widget }],
    ['connections', prereleaseBoards, counts, {}, {}, { connect: ['https://example.org'] }],
  ] as const) {
    test(
      `rejects ${label}`,
      mint({
        setup: () => {
          const { config, panel } = detailBoard(reading)
          Object.assign(panel, change)
          Object.assign(panel.detail_widget, detail)
          Object.assign(panel.detail_widget.module, module)
          return config
        },
        exercise: (config) => contract.boardConfigSchema.safeParse(config),
        verify: (result) =>
          expect(result.error?.issues.map((i) => i.path[4])).toContain('detail_widget'),
      }),
    )
  }
})

describe('build requests', () => {
  function example() {
    return parse(
      readFileSync(new URL('../../../../boards/build-incidents.yaml', import.meta.url), 'utf8'),
    )
  }
  test(
    'admits the published request without a pipeline reading selection',
    mint({
      setup: example,
      exercise: (board) => prereleaseBoards.boardConfigSchema.parse(board),
      verify: (result, board) => expect(result.boards).toEqual(board.boards),
    }),
  )
  const page = parse(
    readFileSync(new URL('../../../../boards/publisher-page.yaml', import.meta.url), 'utf8'),
  ).boards.requests.panels[0].request_widget
  const widget = JSON.parse(example().boards.builds.panels[0].detail_widget.request.manifest).widget
  function transfer() {
    const board = example()
    const panel = board.boards.builds.panels[0]
    panel.contributors = true
    panel.detail_widget.transfer = 'contributors-v1'
    return board
  }
  for (const [projection, contributors] of [
    [['headSha'], false],
    [['headSha', 'author', 'coAuthors'], true],
  ] as const)
    test(
      `preview admits ${projection} as a transfer`,
      mint({
        setup: () => {
          const board = transfer()
          const panel = board.boards.builds.panels[0]
          panel.contributors = contributors
          panel.detail_widget.transfer = projection
          return board
        },
        exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
        verify: (result, board) => expect(result.data?.boards).toEqual(board.boards),
      }),
    )
  test(
    'preserves the explicit names transfer only in preview',
    mint({
      setup: transfer,
      exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
      verify: (result, board) => expect(result.data?.boards).toEqual(board.boards),
    }),
  )
  test(
    'requires the workflow string the transfer grant selects',
    mint({
      setup: () => {
        const board = transfer()
        board.boards.builds.panels[0].pipeline = 42
        return board
      },
      exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
      verify: (result) =>
        expect(result.error?.issues.map((i) => i.path[4]) ?? []).toContain('pipeline'),
    }),
  )
  const request = example().boards.builds.panels[0].detail_widget.request
  const images = { origins: ['https://images.example.org'], reason: 'Artwork' }
  const manifest = JSON.stringify({ ...JSON.parse(request.manifest), images })
  const artwork = {
    ...request,
    manifest,
    integrity: `sha256-${createHash('sha256').update(manifest).digest('base64')}`,
  }
  test(
    'preview admits a names transfer with declared image recipients',
    mint({
      setup: () => {
        const board = transfer()
        board.boards.builds.panels[0].detail_widget.request = artwork
        return board
      },
      exercise: (board) => prereleaseBoards.boardConfigSchema.safeParse(board),
      verify: (result, board) => {
        expect(result.error?.issues).toBeUndefined()
        expect(result.data?.boards).toEqual(board.boards)
      },
    }),
  )
  for (const [label, contract, contributors, change] of [
    ['disabled transfer', supportedBoards, true, {}],
    ['disabled SHA transfer', supportedBoards, false, { transfer: ['headSha'] }],
    [
      'names alongside SHA without consent',
      prereleaseBoards,
      false,
      { transfer: ['headSha', 'author', 'coAuthors'] },
    ],
    ['missing contributors', prereleaseBoards, false, {}],
    ['another projection', prereleaseBoards, true, { transfer: 'checks' }],
    ['no fields', prereleaseBoards, true, { transfer: [] }],
    ['duplicate fields', prereleaseBoards, true, { transfer: ['headSha', 'headSha'] }],
    ['unknown field', prereleaseBoards, true, { transfer: ['headSha', 'email'] }],
    ['co-author names without consent', prereleaseBoards, false, { transfer: ['coAuthors'] }],
    ['page transfer', prereleaseBoards, true, { request: page }],
    ['disabled transfer with images', supportedBoards, true, { request: artwork }],
  ] as const)
    test(
      `rejects ${label}`,
      mint({
        setup: () => {
          const board = transfer()
          const panel = board.boards.builds.panels[0]
          panel.contributors = contributors
          Object.assign(panel.detail_widget, change)
          return board
        },
        exercise: (board) => contract.boardConfigSchema.safeParse(board),
        verify: (result) =>
          expect(result.error?.issues.map((i) => i.path[4]) ?? []).toContain('detail_widget'),
      }),
    )
  for (const [label, contract, panelChange, change] of [
    ['disabled', supportedBoards, {}, {}],
    ['page', prereleaseBoards, {}, { request: page }],
    ['empty label', prereleaseBoards, {}, { label: '  ' }],
    [
      'combined reading',
      prereleaseBoards,
      { contributors: true },
      { reading: 'contributors', module: widget },
    ],
    ['second slot', prereleaseBoards, { contributors: true, contributors_widget: widget }, {}],
    ['whole widget', prereleaseBoards, { widget }, {}],
    ['different panel', prereleaseBoards, { type: 'http-value', url: 'https://example.org' }, {}],
  ] as const)
    test(
      `rejects ${label}`,
      mint({
        setup: () => {
          const config = example()
          const panel = config.boards.builds.panels[0]
          Object.assign(panel, panelChange)
          Object.assign(panel.detail_widget, change)
          return config
        },
        exercise: (config) => contract.boardConfigSchema.safeParse(config),
        verify: (result) =>
          expect(result.error?.issues.map((i) => i.path[4]) ?? []).toContain('detail_widget'),
      }),
    )
})
