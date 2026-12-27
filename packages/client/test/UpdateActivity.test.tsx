import { mint } from '@continuous-excellence/testmints-js/vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ClientEnv } from '@ze-great-dashboard/shared/browser'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { BrowserDiagnosticStore } from '../src/diagnostics.ts'
import type { PollingScheduleSnapshot } from '../src/polling-schedule.ts'
import { UpdateActivity } from '../src/UpdateActivity.tsx'

const env: ClientEnv = {
  assetPath: 'https://assets.example.com/dashboard/1',
  assetPathId: 'id',
  proxyPath: '/api',
  board: 'team',
}
const schedule: PollingScheduleSnapshot = {
  panelId: 'build',
  label: 'Build',
  cadence: 'normal',
  inFlight: false,
  lastRequestStartedAt: '2026-09-03T11:59:00.000Z',
  nextDueAt: '2026-09-03T12:01:00.000Z',
  knownPaths: ['/api/panel/team/build'],
  settings: {
    refreshMillis: 60_000,
    runningRefreshMillis: 15_000,
    runningCompletionRefreshMillis: 5_000,
    runningCompletionWindowMillis: 120_000,
  },
}
function log() {
  const values = new Map<string, string>()
  return new BrowserDiagnosticStore(env, {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  })
}
afterEach(() => vi.useRealTimers())

describe('Update activity', () => {
  describe('dialog disclosure', () => {
    test(
      'shows a new request between ticks even when the schedule is unchanged',
      mint({
        setup: () => {
          vi.useFakeTimers()
          const diagnosticLog = log()
          render(
            <UpdateActivity board={{ panels: [] }} schedules={[schedule]} log={diagnosticLog} />,
          )
          fireEvent.click(screen.getByRole('button', { name: 'Update activity' }))
          vi.advanceTimersByTime(500)
          return { diagnosticLog, path: '/api/panel/team/build' }
        },
        exercise: ({ diagnosticLog, path }) =>
          act(() => diagnosticLog.record({ kind: 'panel-fetch-start', panelId: 'build', path })),
        verify: (_, { path }) => {
          expect(screen.getByTitle(`Observed request: ${path}`)).not.toBeNull()
        },
      }),
    )

    test(
      'keeps the timeline hidden until requested',
      mint({
        setup: () => ({ diagnosticLog: log() }),
        exercise: ({ diagnosticLog }) =>
          render(
            <UpdateActivity board={{ panels: [] }} schedules={[schedule]} log={diagnosticLog} />,
          ),
        verify: () => {
          expect(screen.queryByRole('dialog')).toBeNull()
        },
      }),
    )

    test(
      'exposes the accessible timeline when requested',
      mint({
        setup: () => {
          const diagnosticLog = log()
          diagnosticLog.record({
            kind: 'panel-fetch-start',
            panelId: 'build',
            path: '/api/panel/team/build',
          })
          render(
            <UpdateActivity board={{ panels: [] }} schedules={[schedule]} log={diagnosticLog} />,
          )
          return { user: userEvent.setup() }
        },
        exercise: async ({ user }) => {
          await user.click(screen.getByRole('button', { name: 'Update activity' }))
        },
        verify: () => {
          expect(screen.getByRole('dialog', { name: 'Update activity' })).not.toBeNull()
          expect(screen.getByText('Build')).not.toBeNull()
          expect(screen.getByText('● observed · ◇ expected')).not.toBeNull()
          expect(screen.getByLabelText(/Build, panel build; Normal cadence/)).not.toBeNull()
          expect(screen.getByTitle('Observed request: /api/panel/team/build')).not.toBeNull()
          expect(screen.getByTitle('Expected next poll')).not.toBeNull()
        },
      }),
    )
  })

  describe('automatic dismissal', () => {
    test(
      'dismisses after a minute without interaction',
      mint({
        setup: () => {
          vi.useFakeTimers()
          render(<UpdateActivity board={{ panels: [] }} schedules={[schedule]} log={log()} />)
        },
        exercise: () => {
          const trigger = screen.getByRole('button', { name: 'Update activity' })
          // This controlled-time scenario is about the component's minute timer; avoid user-event's
          // own scheduled interaction timers becoming part of that clock contract.
          fireEvent.click(trigger)
          act(() => vi.advanceTimersByTime(60_000))
          return trigger
        },
        verify: (trigger) => {
          expect(screen.queryByRole('dialog')).toBeNull()
          expect(trigger.getAttribute('aria-expanded')).toBe('false')
        },
      }),
    )

    test(
      'remains open past the original minute when interaction resets dismissal',
      mint({
        setup: () => {
          vi.useFakeTimers()
          render(<UpdateActivity board={{ panels: [] }} schedules={[schedule]} log={log()} />)
        },
        exercise: () => {
          const trigger = screen.getByRole('button', { name: 'Update activity' })
          fireEvent.click(trigger)
          const dialog = screen.getByRole('dialog', { name: 'Update activity' })

          act(() => vi.advanceTimersByTime(59_000))
          fireEvent.pointerDown(dialog)
          act(() => vi.advanceTimersByTime(2_000))
        },
        verify: () => {
          expect(screen.getByRole('dialog', { name: 'Update activity' })).not.toBeNull()
        },
      }),
    )

    test(
      'dismisses after the reset minute window',
      mint({
        setup: () => {
          vi.useFakeTimers()
          render(<UpdateActivity board={{ panels: [] }} schedules={[schedule]} log={log()} />)
        },
        exercise: () => {
          const trigger = screen.getByRole('button', { name: 'Update activity' })
          fireEvent.click(trigger)
          const dialog = screen.getByRole('dialog', { name: 'Update activity' })

          act(() => vi.advanceTimersByTime(59_000))
          fireEvent.pointerDown(dialog)
          act(() => vi.advanceTimersByTime(60_000))
          return trigger
        },
        verify: (trigger) => {
          expect(screen.queryByRole('dialog')).toBeNull()
          expect(trigger.getAttribute('aria-expanded')).toBe('false')
        },
      }),
    )
  })
})
