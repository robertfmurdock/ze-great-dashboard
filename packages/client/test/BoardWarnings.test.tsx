import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { analyzeBoardLayout, type Board } from '@ze-great-dashboard/shared/browser'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { parse } from 'yaml'
import { App } from '../src/App.tsx'
import { BoardWarnings } from '../src/BoardWarnings.tsx'
import { env } from './client-test-fixture.tsx'

describe('BoardWarnings', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function publisherBoard() {
    return parse(
      readFileSync(resolve(import.meta.dirname, '../../../boards/publisher-page.yaml'), 'utf8'),
    ).boards.requests
  }

  for (const [prerelease, origin, reason] of [
    [true, 'https://weather.example.org', 'Page shares Dashboard’s origin'],
    [false, 'https://dashboard.example.org', 'Widget disabled'],
  ] as const)
    test(
      `display stops before contacting the publisher: ${reason}`,
      mint({
        setup: () => {
          const board = parse(
            readFileSync(resolve(import.meta.dirname, '../../../boards/weather.yaml'), 'utf8'),
          ).boards.lobby
          board.panels[0].page.approval = JSON.parse(
            readFileSync(
              resolve(import.meta.dirname, '../../../examples/widgets/pages/weather-grants.json'),
              'utf8',
            ),
          )[0]
          vi.spyOn(window.location, 'origin', 'get').mockReturnValue(origin)
          const fetch = vi.fn(async (_url: string) => Response.json(board))
          vi.stubGlobal('fetch', fetch)
          return { fetch }
        },
        exercise: () => render(<App env={{ ...env, prerelease }} />),
        verify: async (_, { fetch }) => {
          expect((await screen.findByRole('alert')).textContent).toContain(reason)
          expect(fetch.mock.calls.map(([url]) => String(url))).not.toContainEqual(
            expect.stringContaining('weather.example.org'),
          )
        },
      }),
    )
  test(
    'shared origin takes priority over missing approval without starting the page',
    mint({
      setup: async () => {
        const board = publisherBoard()
        const origin = new URL(JSON.parse(board.panels[0].request_widget.manifest).widget.url)
          .origin
        vi.spyOn(window.location, 'origin', 'get').mockReturnValue(origin)
        const fetch = vi.fn(async (_url: string) => Response.json(board))
        vi.stubGlobal('fetch', fetch)
        const user = userEvent.setup()
        render(<App env={{ ...env, prerelease: true }} />)
        const button = await screen.findByRole('button', { name: 'Warnings (1)' })
        return { user, button, fetch }
      },
      exercise: ({ user, button }) => user.click(button),
      verify: (_, { fetch }) => {
        expect(screen.getByRole('alert').textContent).toBe(
          '⚠ Page shares Dashboard’s origin. See Warnings',
        )
        expect(screen.getByRole('dialog').textContent).toContain('dedicated publisher origin')
        expect(screen.queryByTitle('Widget for history')).toBeNull()
        expect(fetch.mock.calls.map(([url]) => String(url))).not.toContainEqual(
          expect.stringMatching(/pages\.example\.org|api\/widget/),
        )
      },
    }),
  )
  test(
    'counts both issues and points signed-in viewers to Security alongside layout downloads',
    mint({
      setup: () => {
        const panel = publisherBoard().panels[0]
        const position = { x: 0, y: 0, w: 6, h: 6 }
        const panels: Board['panels'] = [
          { ...panel, label: 'History', position },
          { id: 'build', type: 'pipeline-status', position },
        ]
        const user = userEvent.setup()
        const auth = { accessToken: 'private-viewer-token' }
        render(
          <BoardWarnings
            panels={panels}
            layout={analyzeBoardLayout(panels)}
            env={{ ...env, prerelease: true }}
            auth={auth}
          />,
        )
        return { user, auth }
      },
      exercise: ({ user }) => user.click(screen.getByRole('button', { name: /Warnings/ })),
      verify: (_, { auth }) => {
        expect(screen.getByRole('button', { name: 'Warnings (2)' })).toBeTruthy()
        const details = screen.getByRole('dialog', { name: 'Warnings' })
        expect(details.textContent).toContain('History (history) — Page approval unconfirmed')
        expect(details.textContent).toContain('Security → External widgets')
        expect(details.textContent).not.toContain(auth.accessToken)
        expect(details.textContent).toContain('overlaps history')
        expect(screen.getAllByRole('button', { name: /Download .* layout/ })).toHaveLength(2)
      },
    }),
  )
  test(
    'reports a failed layout download in the open warning panel',
    mint({
      setup: async () => {
        const layout = analyzeBoardLayout([
          { id: 'overflow', type: 'pipeline-status', position: { x: 12, y: 0, w: 1, h: 1 } },
        ])
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 503 })))
        const user = userEvent.setup()
        render(<BoardWarnings panels={[]} layout={layout} env={env} />)
        await user.click(screen.getByRole('button', { name: 'Warnings (1)' }))
        return { user }
      },
      exercise: ({ user }) =>
        user.click(screen.getByRole('button', { name: 'Download authored layout' })),
      verify: async () => {
        expect((await screen.findByRole('alert')).textContent).toMatch(/could not download/i)
      },
    }),
  )

  test(
    'opens a dialog with issue details and both layout downloads',
    mint({
      setup: () => {
        const board: Board = {
          panels: [
            { id: 'first', type: 'pipeline-status', position: { x: 0, y: 0, w: 8, h: 3 } },
            { id: 'second', type: 'pipeline-status', position: { x: 4, y: 12, w: 8, h: 2 } },
          ],
        }
        const layout = analyzeBoardLayout(board.panels)
        const user = userEvent.setup()
        render(<BoardWarnings panels={[]} layout={layout} env={env} />)
        return { user, issue: board.panels[1] }
      },
      exercise: ({ user }) => user.click(screen.getByRole('button', { name: 'Warnings (1)' })),
      verify: (_output, { issue }) => {
        const dialog = screen.getByRole('dialog', { name: 'Warnings' })
        expect(dialog.textContent).toContain(
          '1 layout issue detected against the intended 12×12 space',
        )
        expect(dialog.textContent).toContain(
          `${issue?.id}: out-of-bounds at (${issue?.position?.x}, ${issue?.position?.y}), ${issue?.position?.w}×${issue?.position?.h}`,
        )
        expect(screen.getAllByRole('button', { name: /Download .* layout/ })).toHaveLength(2)
      },
    }),
  )

  test(
    'returns focus to the warning button after Escape closes the dialog',
    mint({
      setup: async () => {
        const layout = analyzeBoardLayout([
          { id: 'overflow', type: 'pipeline-status', position: { x: 12, y: 0, w: 1, h: 1 } },
        ])
        const user = userEvent.setup()
        render(<BoardWarnings panels={[]} layout={layout} env={env} />)
        const trigger = screen.getByRole('button', { name: 'Warnings (1)' })
        await user.click(trigger)
        await user.tab()
        return { user, trigger }
      },
      exercise: ({ user }) => user.keyboard('{Escape}'),
      verify: (_output, { trigger }) => {
        expect(screen.queryByRole('dialog')).toBeNull()
        expect(document.activeElement).toBe(trigger)
      },
    }),
  )
})
