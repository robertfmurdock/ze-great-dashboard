import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const hash = (body) => createHash('sha256').update(body).digest('base64')

export function buildIncidents(origin, label, version) {
  const files = new Map()
  function artifact(name, body) {
    const digest = hash(body)
    const filename =
      name +
      '-' +
      Buffer.from(digest, 'base64').toString('hex') +
      (name === 'policy' ? '.txt' : '.mjs')
    files.set(filename, body)
    return { url: new URL(filename, origin).href, integrity: `sha256-${digest}` }
  }
  const runtime = readFileSync(new URL('./incidents.mjs', import.meta.url), 'utf8')
  const widget = {
    ...artifact(
      'entry',
      `import {show} from 'summary'; import {version} from 'runtime'; export function render(ctx){return show(ctx,${JSON.stringify(`${label} `)}+version)}`,
    ),
    security_policy: artifact(
      'policy',
      readFileSync(new URL('./incidents.txt', import.meta.url), 'utf8'),
    ),
    imports: [
      {
        name: 'summary',
        ...artifact(
          'summary',
          `import {render} from 'runtime'; export async function show(ctx,label){await render(ctx);ctx.container.querySelector("label").prepend(label)}`,
        ),
      },
      {
        name: 'runtime',
        ...artifact('runtime', `${runtime}\nexport const version=${JSON.stringify(version)}`),
      },
    ],
  }
  const manifest = `${JSON.stringify({ widget, disclosure: 'full-json' }, null, 2)}\n`
  return { files, manifest, integrity: `sha256-${hash(manifest)}` }
}

if (import.meta.main) {
  const [base, directory, label, version] = process.argv.slice(2)
  if (!base?.startsWith('https://') || !base.endsWith('/') || !directory || !label || !version)
    throw Error('Supply HTTPS directory URL ending in /, output directory, label and version')
  const { files, manifest, integrity } = buildIncidents(base, label, version)
  mkdirSync(directory, { recursive: true })
  for (const [name, body] of files) writeFileSync(join(directory, name), body)
  writeFileSync(join(directory, 'manifest.json'), manifest)
  console.log(integrity)
}
