import { mint } from '@continuous-excellence/testmints-js/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { act, StrictMode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../src/App.tsx'
import * as diagnostics from '../src/Diagnostics.tsx'
import { panelFeatures } from '../src/panel-registry.tsx'
import * as activity from '../src/UpdateActivity.tsx'
import { env } from './client-test-fixture.tsx'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function fail(): never {
  throw new Error('PRIVATE_SENTINEL')
}

async function mountBoard() {
  vi.useFakeTimers()
  const values = { build: 'v1', deploy: 'v2' }
  vi.stubGlobal('fetch', async (path: string) => {
    if (path.startsWith('/api/boards/'))
      return Response.json({
        panels: Object.keys(values).map((id) => ({ id, type: 'http-value', refresh: '1s' })),
      })
    if (path === '/api/client') return Response.json(env)
    const id = path.split('/').at(-1) as keyof typeof values
    return Response.json({
      panelId: id,
      state: 'ok',
      observedAt: new Date().toISOString(),
      link: null,
      signal: { type: 'http-value', value: values[id] },
    })
  })
  const board = render(<App env={env} />, { wrapper: StrictMode, onCaughtError: () => {} })
  await act(async () => vi.advanceTimersByTimeAsync(0))
  return { board, values }
}

async function failedPanel() {
  const feature = panelFeatures['http-value']
  const Healthy = feature.Renderer
  let failures = 0
  vi.spyOn(feature, 'Renderer').mockImplementation((props) => {
    if (
      props.envelope?.state === 'ok' &&
      (props.envelope.signal as { value: string }).value === 'v3'
    ) {
      failures++
      fail()
    }
    return <Healthy {...props} />
  })
  const fixture = await mountBoard()
  screen.getByText('v1')
  screen.getByText('v2')
  fixture.values.build = 'v3'
  await act(async () => vi.advanceTimersByTimeAsync(1000))
  return { ...fixture, failures: () => failures }
}

test(
  'keeps a failed view in its named slot while the next poll advances its neighbor',
  mint({
    setup: failedPanel,
    exercise: async ({ values, failures }) => {
      const attempts = failures()
      values.deploy = 'v4'
      await act(async () => vi.advanceTimersByTimeAsync(1000))
      return attempts
    },
    verify: (attempts, { failures, board }) => {
      expect(attempts).toBeGreaterThan(0)
      expect(failures()).toBe(attempts)
      expect(
        screen.getByRole('heading', { name: 'build' }).closest('[data-panel]')?.textContent,
      ).toContain('Panel view unavailable')
      expect(screen.getByText('v4')).toBeTruthy()
      expect(board.container.textContent).not.toMatch(/PRIVATE_SENTINEL|v1|v3/)
    },
  }),
)

test(
  'retries with the latest reading after a correction',
  mint({
    setup: async () => {
      const { values } = await failedPanel()
      values.build = 'v5'
      await act(async () => vi.advanceTimersByTimeAsync(1000))
      return screen.getByRole('button', { name: 'Retry build' })
    },
    exercise: (button) => fireEvent.click(button),
    verify: () => expect(screen.getByText('v5')).toBeTruthy(),
  }),
)

test(
  'clears a failure on a new board without restoring withdrawn readings',
  mint({
    setup: failedPanel,
    exercise: async ({ board, values }) => {
      values.build = 'replacement'
      values.deploy = 'current'
      board.rerender(<App env={{ ...env, board: 'next' }} />)
      await act(async () => vi.advanceTimersByTimeAsync(0))
    },
    verify: (_, { board }) => {
      expect(screen.getByText('replacement')).toBeTruthy()
      expect(board.container.textContent).not.toMatch(/unavailable|v2|v3/)
    },
  }),
)

test(
  'keeps readings visible when Diagnostics throws',
  mint({
    setup: () => vi.spyOn(diagnostics, 'Diagnostics').mockImplementation(fail),
    exercise: mountBoard,
    verify: ({ board }) => {
      expect(screen.getByText('v1')).toBeTruthy()
      expect(screen.getByRole('alert').textContent).toContain('Diagnostics unavailable')
      expect(board.container.textContent).not.toContain('PRIVATE_SENTINEL')
    },
  }),
)

test(
  'replaces a broken shell with a safe board message and preserves the security warning',
  mint({
    setup: () => vi.spyOn(activity, 'UpdateActivity').mockImplementation(fail),
    exercise: () =>
      render(<App env={{ ...env, security: 'warning' }} />, { onCaughtError: () => {} }),
    verify: ({ container }) => {
      expect(screen.getByRole('heading', { name: /Board view unavailable/ })).toBeTruthy()
      expect(
        screen.getByRole('alert', { name: /unauthenticated deployment warning/i }),
      ).toBeTruthy()
      expect(container.textContent).not.toContain('PRIVATE_SENTINEL')
    },
  }),
)

test(
  'retrying the board preserves the viewer’s Pause choice',
  mint({
    setup: async () => {
      const { board } = await mountBoard()
      const pause = screen.getByRole('button', { name: 'Pause motion' })
      fireEvent.click(pause)
      const fault = vi.spyOn(activity, 'UpdateActivity').mockImplementation(fail)
      board.rerender(<App env={{ ...env, board: 'next' }} />)
      fault.mockRestore()
      return screen.getByRole('button', { name: 'Retry board' })
    },
    exercise: async (retry) => {
      fireEvent.click(retry)
      await act(async () => vi.advanceTimersByTimeAsync(0))
    },
    verify: () =>
      expect(
        screen.getByRole('button', { name: 'Pause motion' }).getAttribute('aria-pressed'),
      ).toBe('true'),
  }),
)
