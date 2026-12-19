import { readFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { describe, expect, test } from 'vitest'
import { parse } from 'yaml'
import { prereleaseBoards, supportedBoards } from '../../src/board-config.ts'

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
