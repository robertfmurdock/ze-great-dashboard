import { randomUUID } from 'node:crypto'
import { mkdir, mkdtempDisposable, readdir, readFile, writeFile } from 'node:fs/promises'
import { cpus, loadavg, tmpdir } from 'node:os'
import { join } from 'node:path'
import { readRun } from '@continuous-excellence/testmints-js/node'
import { browserTimings } from './browser-timings.ts'

export function sampleDirectory(label) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(label)) throw Error('Use a simple measurement label')
  return join('.browser-measurements', label)
}

export async function measureBrowser(directory, environment, launch) {
  await mkdir(directory, { recursive: true })
  const file = join(directory, `${Date.now()}-${randomUUID()}.json`)
  // An interrupted or failed repetition must remain visible to the comparison.
  await writeFile(file, '{}', { flag: 'wx' })
  await using raw = await mkdtempDisposable(join(tmpdir(), 'browser-measure-'))
  const startLoad = loadavg()[0]
  const start = performance.now()
  const result = await launch(raw.path)
  const elapsedMs = Math.round(performance.now() - start)
  const endLoad = loadavg()[0]
  if (result.exitCode !== 0) return result

  const { config, stats } = JSON.parse(await readFile(join(raw.path, 'playwright.json'), 'utf8'))
  const runs = await readdir(join(raw.path, 'mint'))
  if (runs.length !== 1) throw Error('Expected exactly one Testmints recording')
  const run = await readRun(join(raw.path, 'mint', runs[0]))
  const timings = browserTimings(run)
  if (stats.skipped || stats.flaky || stats.unexpected || stats.expected !== run.attempts.length)
    throw Error('Playwright did not record one pass per measured case')
  const processors = cpus()
  const sample = {
    runId: run.manifest.runId,
    conditions: {
      ...environment,
      workers: config.workers,
      actualWorkers: config.metadata.actualWorkers,
      node: process.version,
      platform: process.platform,
      cpu: processors[0].model,
      logicalCpus: processors.length,
    },
    startLoad,
    endLoad,
    elapsedMs,
    ...timings,
  }
  await writeFile(file, JSON.stringify(sample, null, 2))
  console.log(`Measured ${stats.expected} test(s) in ${elapsedMs}ms → ${file}`)
  return result
}
