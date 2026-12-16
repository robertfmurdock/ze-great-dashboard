import { mint } from '@continuous-excellence/testmints-js/vitest'
import type { Panel, TestHistory, TestHistorySample } from '@ze-great-dashboard/shared/browser'
import { describe, expect, test } from 'vitest'
import { BrowserPanelMemory } from '../../src/panel-memory.ts'

const panel: Panel = {
  id: 'tests',
  type: 'test-count',
  source: 'github',
  pipeline: 'ci.yml',
  test_results: { artifact: 'evidence', entry: 'tests.json' },
}
function fixture() {
  const clock = { value: Date.parse('2026-11-05T00:00:00Z') }
  const values = new Map<string, string>()
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
  }
  return { clock, storage, memory: new BrowserPanelMemory(storage, () => new Date(clock.value)) }
}
function inspection(samples: TestHistorySample[] = [], complete = true): TestHistory {
  return { inspectedAt: '2026-11-05T00:00:00Z', inspectedRuns: samples.length, complete, samples }
}
function sample(id: number, total: number, attempt = 1): TestHistorySample {
  return {
    id: String(id),
    total,
    successful: true,
    attempt,
    updatedAt: new Date(Date.UTC(2026, 10, 4, id)).toISOString(),
  }
}
function live(reading: TestHistorySample) {
  const { total, successful, ...run } = reading
  return {
    panelId: panel.id,
    state: 'ok',
    observedAt: '2026-11-05T00:00:00Z',
    link: null,
    signal: { type: 'test-count', status: 'reported', total, successful, run },
  } as const
}
describe('repair scheduling persistence', () => {
  test(
    'merged source readings and incomplete-inspection context survive reload',
    mint({
      setup: () => {
        const world = fixture()
        const current = sample(3, 120)
        const previous = [sample(1, 100), sample(2, 110)]
        const envelope = live(current)
        world.memory.observeTests('team', panel, envelope)
        world.memory.finishTestRepair('team', panel, inspection(previous, false))
        const reloaded = new BrowserPanelMemory(world.storage, () => new Date(world.clock.value))
        return {
          reloaded,
          envelope,
          expected: [...previous, current].map((reading) => reading.total),
        }
      },
      exercise: ({ reloaded, envelope }) => reloaded.testDirection('team', panel, envelope),
      verify: (direction, { expected }) => {
        expect(direction?.totals).toEqual(expected)
        expect(direction?.explanation).toContain('inspection was incomplete')
      },
    }),
  )
  test(
    'the attempt throttle survives reloads',
    mint({
      setup: () => {
        const world = fixture()
        world.memory.beginTestRepair('team', panel)
        return { memory: new BrowserPanelMemory(world.storage, () => new Date(world.clock.value)) }
      },
      exercise: ({ memory }) => memory.testRepairDue('team', panel),
      verify: (due) => expect(due).toBe(false),
    }),
  )
})

describe('historical merge and live-run anchoring', () => {
  test(
    'polling the displayed run after repair retains its anchored direction',
    mint({
      setup: () => {
        const world = fixture()
        const current = sample(3, 120)
        const previous = [sample(1, 100), sample(2, 110)]
        const envelope = live(current)
        world.memory.observeTests('team', panel, envelope)
        world.memory.finishTestRepair('team', panel, inspection([...previous, sample(4, 130)]))
        return {
          ...world,
          envelope,
          expected: [...previous, current].map((reading) => reading.total),
        }
      },
      exercise: ({ memory, envelope }) => memory.observeTests('team', panel, envelope),
      verify: (direction, { expected }) => expect(direction?.totals).toEqual(expected),
    }),
  )
})

describe('retry evidence in browser memory', () => {
  function withPrevious() {
    const { memory } = fixture()
    const previous = sample(1, 579)
    const current = sample(2, 1302)
    memory.observeTests('team', panel, live(previous))
    return { memory, previous, current }
  }
  test(
    'a failed retry excludes the earlier success',
    mint({
      setup: () => {
        const { memory, previous, current } = withPrevious()
        memory.observeTests('team', panel, live({ ...previous, attempt: 2, successful: false }))
        return { memory, current }
      },
      exercise: ({ memory, current }) => memory.observeTests('team', panel, live(current)),
      verify: (direction, { current }) => expect(direction?.totals).toEqual([current.total]),
    }),
  )
  test(
    'repair inserts the successful retry and a late first attempt cannot displace it',
    mint({
      setup: () => {
        const { memory, previous, current } = withPrevious()
        const retry = sample(1, 1302, 2)
        const envelope = live(current)
        memory.observeTests('team', panel, envelope)
        memory.finishTestRepair('team', panel, inspection([retry]))
        memory.finishTestRepair('team', panel, inspection([previous]))
        return { memory, envelope, retry, current }
      },
      exercise: ({ memory, envelope }) => memory.testDirection('team', panel, envelope),
      verify: (direction, { retry, current }) =>
        expect(direction).toMatchObject({ mode: 'quiet', totals: [retry.total, current.total] }),
    }),
  )
  test(
    'an unavailable retry in repair supersedes a cached successful attempt',
    mint({
      setup: () => {
        const { memory, previous, current } = withPrevious()
        const unavailableRuns = [{ id: previous.id, updatedAt: previous.updatedAt, attempt: 2 }]
        memory.finishTestRepair('team', panel, {
          ...inspection([], false),
          inspectedRuns: 1,
          unavailableRuns,
        })
        return { memory, current }
      },
      exercise: ({ memory, current }) => memory.observeTests('team', panel, live(current)),
      verify: (direction, { current }) => {
        expect(direction?.totals).toEqual([current.total])
        expect(direction?.explanation).toContain('inspection was incomplete')
      },
    }),
  )
  test(
    'a live artifact error prevents reuse of an earlier successful attempt',
    mint({
      setup: () => {
        const { memory, previous, current } = withPrevious()
        memory.observeTests('team', panel, {
          panelId: panel.id,
          state: 'error',
          observedAt: previous.updatedAt,
          link: null,
          error: { kind: 'upstream-error', message: 'Unavailable' },
          unavailableTestRun: { id: previous.id, updatedAt: previous.updatedAt, attempt: 2 },
        })
        return { memory, current }
      },
      exercise: ({ memory, current }) => memory.observeTests('team', panel, live(current)),
      verify: (direction, { current }) => expect(direction?.totals).toEqual([current.total]),
    }),
  )
  test(
    'legacy cached totals without workflow outcomes do not establish a baseline',
    mint({
      setup: () => {
        const { memory, storage, clock } = fixture()
        const legacy = sample(1, 579)
        delete legacy.successful
        memory.observeTests('team', panel, live(legacy))
        return {
          memory: new BrowserPanelMemory(storage, () => new Date(clock.value)),
          current: sample(2, 1302),
        }
      },
      exercise: ({ memory, current }) => memory.observeTests('team', panel, live(current)),
      verify: (direction, { current }) => expect(direction?.totals).toEqual([current.total]),
    }),
  )
})

describe('current workflow outcome', () => {
  test(
    'a failed current build never inherits the prior direction',
    mint({
      setup: () => {
        const { memory } = fixture()
        memory.observeTests('team', panel, live(sample(1, 100)))
        memory.observeTests('team', panel, live(sample(2, 1302)))
        return { memory, failed: live({ ...sample(3, 579), successful: false }) }
      },
      exercise: ({ memory, failed }) => memory.observeTests('team', panel, failed),
      verify: (direction) => expect(direction).toBeUndefined(),
    }),
  )
})
