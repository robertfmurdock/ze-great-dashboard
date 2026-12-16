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

  for (const [name, field, value] of [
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
