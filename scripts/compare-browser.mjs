import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { sampleDirectory } from './browser-measurements.mjs'
import { phaseNames as phases } from './browser-timings.ts'

function median(values) {
  const sorted = values.toSorted((a, b) => a - b)
  const half = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
}

function total(times) {
  return phases.reduce((sum, phase) => sum + times[phase], 0)
}

export function compareBrowser(before, after) {
  if (!before.length || !after.length) throw Error('Both labels need measurements')
  const runs = [...before, ...after]
  const seen = new Set()
  const { conditions, phases: baseline } = before[0]
  for (const run of runs) {
    if (
      !run.runId ||
      !Number.isSafeInteger(run.conditions?.workers) ||
      run.conditions.workers < 1 ||
      !Object.keys(run.phases ?? {}).length ||
      ![run.elapsedMs, run.startLoad, run.endLoad].every(valid)
    )
      throw Error('Incomplete browser measurement')
    if (seen.has(run.runId)) throw Error('Same run included twice')
    seen.add(run.runId)
    if (!isDeepStrictEqual(run.conditions, conditions))
      throw Error(
        `Different run conditions in ${run.runId}: ${JSON.stringify(run.conditions)} vs ${JSON.stringify(conditions)}`,
      )
    const added = Object.keys(run.phases).filter((title) => !Object.hasOwn(baseline, title))
    const missing = Object.keys(baseline).filter((title) => !Object.hasOwn(run.phases, title))
    if (added.length || missing.length)
      throw Error(
        `Different workload in ${run.runId}. Added ${JSON.stringify(added)}, missing ${JSON.stringify(missing)}`,
      )
    for (const [title, times] of Object.entries(run.phases))
      if (!phases.every((phase) => valid(times?.[phase])))
        throw Error(`Missing timing for ${title}`)
  }
  const delta = (read) => median(after.map(read)) - median(before.map(read))
  const changes = Object.keys(baseline)
    .map((title) => ({
      title,
      ...Object.fromEntries(
        phases.map((phase) => [phase, delta((run) => run.phases[title][phase])]),
      ),
      total: delta((run) => total(run.phases[title])),
    }))
    .sort((a, b) => Math.abs(b.total) - Math.abs(a.total))
  const work = (run) => Object.values(run.phases).reduce((sum, times) => sum + total(times), 0)
  const samples = runs.map(({ runId, elapsedMs, startLoad, endLoad }, i) => ({
    group: i < before.length ? 'before' : 'after',
    runId,
    startLoad,
    endLoad,
    elapsedMs,
    summedWorkMs: work(runs[i]),
  }))
  return {
    conditions,
    samples,
    elapsedDeltaMs: delta((run) => run.elapsedMs),
    workDeltaMs: delta(work),
    changes,
  }
}

function valid(n) {
  return Number.isFinite(n) && n >= 0
}

async function readSamples(label) {
  const dir = sampleDirectory(label)
  const files = (await readdir(dir)).filter((file) => file.endsWith('.json')).sort()
  return Promise.all(
    files.map(async (file) => {
      const path = join(dir, file)
      const sample = JSON.parse(await readFile(path, 'utf8'))
      if (!sample?.runId)
        throw Error(`Unfinished measurement in ${path}. Collect a new group with a fresh label.`)
      return sample
    }),
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 4) throw Error('Usage: npm run compare:browser -- BEFORE AFTER')
    const [before, after] = await Promise.all(process.argv.slice(2).map(readSamples))
    const report = compareBrowser(before, after)
    console.log(report.conditions)
    if (before.length < 2 || after.length < 2)
      console.warn('Single sample on at least one side. Repeat before estimating a change.')
    console.table(
      report.samples.map(({ startLoad, endLoad, group, elapsedMs, summedWorkMs }) => ({
        group,
        elapsedMs,
        summedWorkMs,
        startLoad: Math.round(startLoad * 10) / 10,
        endLoad: Math.round(endLoad * 10) / 10,
      })),
    )
    console.log(
      'Inspect one-minute load averages and repeat under similar load before drawing conclusions.',
    )
    console.log(
      `After minus before (medians): ${report.elapsedDeltaMs}ms elapsed, ${report.workDeltaMs}ms summed phase work`,
    )
    console.table(report.changes)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
