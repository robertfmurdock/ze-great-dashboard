import assert from 'node:assert/strict'
import { readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { localProductionJob } from '../examples/widgets/local-production-job.mjs'
import { publishIncidents } from './production-fixture.mjs'

export async function productionDeployments({
  directory,
  publisher,
  kind,
  assets,
  files,
  redirectEntry,
}) {
  const job = localProductionJob(directory, publisher)
  const { origin } = publisher
  const prefix = kind === 'page' ? 'page-' : ''
  const promotion = join(directory, 'promotion.json')
  const promote = (record) => writeFile(promotion, JSON.stringify(record), { mode: 0o600 })
  const source = `${origin}/incidents/`
  await promote({ source, ...publishIncidents(files, origin, 1, kind) })
  await job.trigger()
  const active = () => readFile(join(directory, 'active.json'), 'utf8')
  const original = await active()

  const next = { source, ...publishIncidents(files, origin, 2, kind) }
  await promote({ ...next, source: `${origin}/other/` })
  await assert.rejects(job.trigger(), /Wrong promotion source/)
  assert.equal(await active(), original)

  await promote(next)
  redirectEntry(true)
  await assert.rejects(job.trigger(), /Artifact HTTP 302/)
  assert.equal(await active(), original)
  redirectEntry(false)

  await job.trigger()
  const fixed = await job.candidate(`${assets}/${prefix}fixed.yaml`, `${assets}/build`)
  await unlink(promotion)
  await job.rollback(1)
  assert.equal(await active(), original)
  const restored = await job.candidate(`${assets}/${prefix}restored.yaml`, `${assets}/build`)
  return { [`${prefix}fixed`]: fixed, [`${prefix}restored`]: restored }
}
