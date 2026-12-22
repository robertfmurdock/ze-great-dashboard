import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { productionJob } from '../examples/widgets/production-release.mjs'

const pin = (text) => `sha256-${createHash('sha256').update(text).digest('base64')}`
const disclosure = 'Shows incidents for checkout. Receives the full JSON response.'
export function productionFixture(directory, kind = 'module') {
  const endpoint = 'https://api.example.org/graphql'
  const origin = 'https://publisher.example.org'
  const files = new Map()
  const policy = {
    ENABLE_PRERELEASE_FEATURES: 'true',
    trustFutureReleases: true,
    ...(kind === 'page' ? { trustedPageOrigin: origin } : {}),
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
  function publish(version, change) {
    latest = publishIncidents(files, origin, version, kind, change)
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
    publishModule(version) {
      latest = publishIncidents(files, origin, version, 'module')
    },
    files,
    resolutions: () => resolutions,
    read: async () => JSON.parse(await readFile(active, 'utf8')),
  }
}

export function publishIncidents(files, origin, version, kind, change = () => {}) {
  const base = `${origin}/incidents/${version}/`
  function put(name, body) {
    const url = base + name
    files.set(url, body)
    return { url, integrity: pin(body) }
  }
  const message = version === 1 ? '"No incidents"' : 'reply.errors[0].message'
  const query =
    'query Incidents($service: String!, $severity: String!) { incidents(service: $service, severity: $severity) { title } }'
  function page() {
    const html = put(
      'index.html',
      `<!doctype html><body><script type="module">
      const {port1, port2} = new MessageChannel()
      port1.onmessage = ({data: {resource}}) => {
        port1.onmessage = ({data: {result: reply}}) => {
          document.body.textContent = reply.errors ? ${message} : 'Loaded'
        }
        port1.postMessage('ready')
        const body = JSON.stringify({query: '${query}', variables: {service: resource, severity:'warning'}})
        port1.postMessage({type:'request', id:1, body})
      }
      parent.postMessage('widget-page-v1','*',[port2])
    </script>`,
    )
    return { mode: 'page', ...html }
  }
  function moduleEntry() {
    const helper = put('error.mjs', `export function explain(reply){return ${message}}`)
    const entry = put(
      'entry.mjs',
      `import {explain} from './error.mjs'
    export async function render({container,config,request}){
      const query = '${query}'
      const reply = await request(JSON.stringify({query,variables:{service:config.resource,severity:'warning'}}))
      container.textContent = reply.errors ? explain(reply) : 'Loaded'
    }`,
    )
    return { ...entry, imports: [helper] }
  }
  const entry = kind === 'page' ? page() : moduleEntry()
  const pkg = {
    widget: { ...entry, security_policy: put('policy.txt', disclosure) },
    disclosure: 'full-json',
  }
  change(pkg, put)
  return { version, integrity: put('manifest.json', JSON.stringify(pkg)).integrity }
}
