import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { checkEvidence } from './check-evidence.mjs'
import { junitCounts } from './test-summary.mjs'

const preparationSteps = ['auth0', 'compose', 'consumer', 'dashboard']

export async function omitBrowserStep(directory, name) {
  if (!directory) return
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, `${name}.json`), '{"omitted":true}')
}

export async function timeBrowserStep(directory, name, run) {
  if (!directory) return run()
  const start = performance.now()
  let passed = false
  try {
    const result = await run()
    passed = result === undefined || result.exitCode === 0
    return result
  } finally {
    const durationMs = Math.round(performance.now() - start)
    await writeFile(join(directory, `${name}.json`), JSON.stringify({ durationMs, passed }))
  }
}

async function stepResult(directory, name, suite = false) {
  const result = { name, status: 'incomplete' }
  try {
    const timing = JSON.parse(await readFile(join(directory, `${name}.json`), 'utf8'))
    if (!timing) return result
    if (name !== 'main' && timing.omitted === true) return { name, status: 'omitted' }
    if (
      !Number.isSafeInteger(timing.durationMs) ||
      timing.durationMs < 0 ||
      typeof timing.passed !== 'boolean'
    )
      return result
    result.durationMs = timing.durationMs
    if (!suite) return { ...result, status: timing.passed ? 'passed' : 'failed' }
    const xml = await readFile(
      join(directory, name === 'main' ? checkEvidence.playwrightJUnit : `${name}.xml`),
      'utf8',
    )
    const counts = junitCounts(xml)
    const expected = Number(/<testsuites\b[^>]*\btests="(\d+)"/.exec(xml)?.[1])
    if (!counts.total || counts.total !== expected || !xml.trimEnd().endsWith('</testsuites>'))
      return result
    result.counts = counts
    result.status = timing.passed && !counts.failed ? 'passed' : 'failed'
    return result
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return result
    throw error
  }
}

export async function browserCost(directory, durationMs) {
  const preparation = await Promise.all(preparationSteps.map((name) => stepResult(directory, name)))
  const suites = await Promise.all(
    ['installed', 'main'].map((name) => stepResult(directory, name, true)),
  )
  const measured = [...preparation, ...suites].reduce(
    (sum, step) => sum + (step.durationMs ?? 0),
    0,
  )
  return { preparation, suites, unattributedMs: durationMs - measured }
}

export function browserCostMarkdown({ preparation, suites, unattributedMs }, formatDuration) {
  return [
    '### Browser preparation',
    '',
    '| Step | Status | Elapsed |',
    '| --- | --- | --- |',
    ...preparation.map(
      ({ name, status, durationMs }) =>
        `| ${name} | ${status} | ${durationMs === undefined ? '—' : formatDuration(durationMs)} |`,
    ),
    '',
    '### Browser child processes',
    '',
    '| Suite | Status | Elapsed | Tests | Passed | Failed | Skipped |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...suites.map(
      ({ name, status, durationMs, counts }) =>
        `| ${name} | ${status} | ${durationMs === undefined ? '—' : formatDuration(durationMs)} | ${counts?.total ?? '—'} | ${counts?.passed ?? '—'} | ${counts?.failed ?? '—'} | ${counts?.skipped ?? '—'} |`,
    ),
    '',
    `Unattributed browser stage time: ${formatDuration(unattributedMs)}`,
    '',
  ]
}
