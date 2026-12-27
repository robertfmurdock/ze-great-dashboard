import { fileURLToPath } from 'node:url'

import type { AttemptResource, SavedRun } from '@continuous-excellence/testmints-js/node'

export const phaseNames = ['setup', 'exercise', 'verify', 'teardown'] as const

// Playwright's CLI resolves package names with require.resolve. The reporter is ESM-only.
export const testmintsReporter = fileURLToPath(
  import.meta.resolve('@continuous-excellence/testmints-js/playwright/reporter'),
)

function resourceTimes({ label, acquisition, release }: AttemptResource) {
  if (release?.status !== 'passed' || (acquisition && acquisition.status !== 'passed'))
    throw Error('Missing or unsuccessful resource operation')
  return acquisition
    ? { label, acquireMs: acquisition.durationMs, releaseMs: release.durationMs }
    : { label, releaseMs: release.durationMs }
}

export function browserTimings(run: SavedRun) {
  if (run.incomplete || run.failed || !run.attempts.length || run.testResults.length)
    throw Error('Incomplete or unsuccessful Testmints run')

  const phases = new Map<string, Record<string, number>>()
  const resources = []
  type Use = { title: string; mode: 'wait' | 'reuse'; waitMs: number }
  const uses = new Map<string, Use[]>()
  const shared = []
  for (const { preparationId, producerId, status, durationMs, resources } of run.preparations) {
    if (status !== 'passed') throw Error('Unsuccessful shared preparation')
    const consumers: Use[] = []
    uses.set(preparationId, consumers)
    shared.push({
      producerId,
      durationMs,
      resources: resources.map(resourceTimes),
      uses: consumers,
    })
  }
  for (const attempt of run.attempts) {
    // Playwright's reporter includes the unnamed root and default project in the title path.
    const title = attempt.title.replace(/^( > )+/, '')
    if (phases.has(title)) throw Error(`Repeated attempt or ambiguous title: ${title}`)
    if (attempt.results.length !== 1 || attempt.results[0]?.status !== 'passed')
      throw Error(`Missing or unsuccessful runner result: ${title}`)
    const times = Object.fromEntries(
      attempt.phases.map(({ phase, durationMs }) => [phase, Math.round(durationMs)]),
    )
    if (
      attempt.status !== 'passed' ||
      attempt.phases.length !== phaseNames.length ||
      attempt.phases.some(({ status }) => status !== 'passed') ||
      !phaseNames.every((phase) => Number.isFinite(times[phase]))
    )
      throw Error(`Missing or unsuccessful phase: ${title}`)
    phases.set(title, times)
    for (const resource of attempt.resources) resources.push({ title, ...resourceTimes(resource) })
    for (const { preparationId, mode, waitMs } of attempt.sharedUses) {
      const consumers = uses.get(preparationId)
      if (!consumers) throw Error('Missing shared preparation')
      consumers.push({ title, mode, waitMs })
    }
  }
  return { phases: Object.fromEntries(phases), resources, shared }
}
