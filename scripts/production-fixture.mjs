import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { productionJob } from '../examples/widgets/production-release.mjs'

const pin = (text) => `sha256-${createHash('sha256').update(text).digest('base64')}`
const disclosure = 'Shows incidents for checkout. Receives the full JSON response.'
export function productionFixture(directory, endpoint = 'https://api.example.org/graphql') {
  const origin = new URL(endpoint).origin
  const files = new Map()
  const policy = {
    ENABLE_PRERELEASE_FEATURES: 'true',
    trustFutureReleases: true,
    origin,
    widget: 'incidents',
    endpoint,
    resource: 'checkout',
    credential: 'feed',
    approval: 'public',
    policyPin: pin(disclosure),
    revoked: [],
  }
  let resolutions = 0
  let latest
  function publish(version, change = () => {}) {
    const base = `${origin}/incidents/${version}/`
    function put(name, body) {
      const url = base + name
      files.set(url, body)
      return { url, integrity: pin(body) }
    }
    const message = version === 1 ? '"No incidents"' : 'reply.errors[0].message'
    const helper = put('error.mjs', `export function explain(reply){return ${message}}`)
    const entry = put(
      'entry.mjs',
      `import {explain} from './error.mjs'
    export async function render({container,config,request}){
      const query = 'query Incidents($service: String!, $severity: String!) { incidents(service: $service, severity: $severity) { title } }'
      const reply = await request(JSON.stringify({query,variables:{service:config.resource,severity:'warning'}}))
      container.textContent = reply.errors ? explain(reply) : 'Loaded'
    }`,
    )
    const pkg = {
      widget: { ...entry, security_policy: put('policy.txt', disclosure), imports: [helper] },
      disclosure: 'full-json',
    }
    change(pkg)
    latest = { version, integrity: put('manifest.json', JSON.stringify(pkg)).integrity }
  }
  const job = productionJob({
    directory,
    administrator: () => policy,
    production: (source) => {
      if (source !== `${origin}/incidents/`) throw Error('Unknown production source')
      resolutions++
      return latest
    },
    artifact: (url) => files.get(url),
  })
  const active = join(directory, 'active.json')
  return {
    job,
    policy,
    publish,
    files,
    resolutions: () => resolutions,
    read: async () => JSON.parse(await readFile(active, 'utf8')),
  }
}

export async function productionDeployments(directory, endpoint) {
  const fixture = productionFixture(directory, endpoint)
  fixture.publish(1)
  await fixture.job.trigger()
  fixture.publish(2)
  await fixture.job.trigger()
  const fixed = await fixture.read()
  await fixture.job.rollback(1)
  return { fixed, restored: await fixture.read(), files: fixture.files }
}
