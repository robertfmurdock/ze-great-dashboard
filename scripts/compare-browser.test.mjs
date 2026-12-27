import { mint } from '@continuous-excellence/testmints-js/vitest'
import { expect, test } from 'vitest'
import { compareBrowser } from './compare-browser.mjs'

function sample(runId) {
  return {
    runId,
    conditions: { workers: 2 },
    startLoad: 3,
    endLoad: 4,
    elapsedMs: 70,
    phases: {
      'open report': { setup: 40, exercise: 10, verify: 10, teardown: 2 },
      'close report': { setup: 15, exercise: 5, verify: 9, teardown: 1 },
    },
  }
}

test(
  'moving a wait into exercise leaves summed work unchanged even when the runner finishes sooner',
  mint({
    setup: () => {
      const before = [sample('a'), sample('b'), sample('c')]
      before[1].elapsedMs = 200
      const after = [sample('x'), sample('y'), sample('z')]
      for (const run of after) {
        run.phases['open report'] = { setup: 10, exercise: 40, verify: 10, teardown: 2 }
        run.elapsedMs = 65
      }
      after[2].endLoad = 210
      return { before, after }
    },
    exercise: ({ before, after }) => compareBrowser(before, after),
    verify: (report) => {
      expect(report.samples).toHaveLength(6)
      expect(report.samples[5]).toMatchObject({ endLoad: 210, elapsedMs: 65, summedWorkMs: 92 })
      expect(report.elapsedDeltaMs).toBe(-5)
      expect(report.workDeltaMs).toBe(0)
      expect(report.changes).toContainEqual({
        title: 'open report',
        setup: -30,
        exercise: 30,
        verify: 0,
        teardown: 0,
        total: 0,
      })
    },
  }),
)

for (const [fault, change, reason] of [
  [
    'same count with a different action',
    (run) => {
      run.phases['export report'] = run.phases['open report']
      delete run.phases['open report']
    },
    /export report.*open report/,
  ],
  [
    'missing measurement',
    (run) => {
      delete run.phases['open report'].verify
    },
    /Missing timing/,
  ],
  [
    'different worker budget',
    (run) => {
      run.conditions.workers = 4
    },
    /Different run conditions/,
  ],
  [
    'same recording on both sides',
    (run) => {
      run.runId = 'before'
    },
    /Same run/,
  ],
  [
    'interrupted repetition',
    (run) => {
      delete run.runId
    },
    /Incomplete/,
  ],
]) {
  test(
    `refuses a comparison with ${fault}`,
    mint({
      setup: () => {
        const repeated = sample('repeat')
        change(repeated)
        return { before: [sample('before')], after: [sample('after'), repeated] }
      },
      exercise: ({ before, after }) => {
        try {
          compareBrowser(before, after)
        } catch (error) {
          return error
        }
        throw Error('Accepted a misleading comparison')
      },
      verify: (error) => expect(error.message).toMatch(reason),
    }),
  )
}
