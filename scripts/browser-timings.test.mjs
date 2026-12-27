import { mint } from '@continuous-excellence/testmints-js/vitest'
import { expect, test } from 'vitest'
import { browserTimings } from './browser-timings.ts'

function passed(title) {
  return {
    title: ` >  > ${title}`,
    status: 'passed',
    results: [{ status: 'passed' }],
    phases: ['setup', 'exercise', 'verify', 'teardown'].map((phase, index) => ({
      phase,
      status: 'passed',
      durationMs: index + 1.25,
    })),
    resources: [],
    sharedUses: [],
  }
}

function recording(...attempts) {
  return { failed: false, incomplete: false, attempts, preparations: [], testResults: [] }
}

test(
  'retains dashboard startup and release separately from cleanup-only service time',
  mint({
    setup: () => {
      const attempt = passed('private reading')
      attempt.resources = [
        {
          label: 'dashboard',
          acquisition: { status: 'passed', durationMs: 0.75 },
          release: { status: 'passed', durationMs: 0.5 },
        },
        { label: 'service', release: { status: 'passed', durationMs: 0.25 } },
      ]
      return recording(attempt, passed('preview'))
    },
    exercise: browserTimings,
    verify: ({ phases, resources }) => {
      expect(Object.keys(phases)).toEqual(['private reading', 'preview'])
      expect(phases.preview).toEqual({ setup: 1, exercise: 2, verify: 3, teardown: 4 })
      expect(resources).toStrictEqual([
        { title: 'private reading', label: 'dashboard', acquireMs: 0.75, releaseMs: 0.5 },
        { title: 'private reading', label: 'service', releaseMs: 0.25 },
      ])
    },
  }),
)

test(
  'counts a shared preparation once and distinguishes waiting from reuse',
  mint({
    setup: () => {
      const run = recording(passed('cold'), passed('warm'))
      const preparationId = 'one'
      run.preparations.push({
        preparationId,
        producerId: 'worker',
        status: 'passed',
        durationMs: 5,
        resources: [],
      })
      run.attempts[0].sharedUses.push({ preparationId, mode: 'wait', waitMs: 6 })
      run.attempts[1].sharedUses.push({ preparationId, mode: 'reuse', waitMs: 0 })
      return run
    },
    exercise: browserTimings,
    verify: ({ shared }) => {
      expect(shared).toEqual([
        {
          producerId: 'worker',
          durationMs: 5,
          resources: [],
          uses: [
            { title: 'cold', mode: 'wait', waitMs: 6 },
            { title: 'warm', mode: 'reuse', waitMs: 0 },
          ],
        },
      ])
    },
  }),
)

for (const [problem, change, expected] of [
  [
    'unrecorded cleanup',
    (run) => {
      run.incomplete = true
    },
    /Incomplete/,
  ],
  ['retry', (run) => run.attempts.push(passed('preview')), /Repeated attempt/],
  [
    'skipped result',
    (run) => {
      run.attempts[0].results[0].status = 'skipped'
    },
    /runner result/,
  ],
  ['missing phase', (run) => run.attempts[0].phases.pop(), /phase/],
]) {
  test(
    `rejects timings with ${problem}`,
    mint({
      setup: () => {
        const run = recording(passed('preview'))
        change(run)
        return run
      },
      exercise: (run) => {
        try {
          browserTimings(run)
        } catch (error) {
          return error
        }
        throw Error('Accepted misleading timings')
      },
      verify: (error) => expect(error.message).toMatch(expected),
    }),
  )
}
