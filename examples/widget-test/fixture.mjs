import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

const digest = (body) => createHash('sha256').update(body)
const pin = (body) => `sha256-${digest(body).digest('base64')}`

export async function prepareModule(widget, policy) {
  const files = new Map()
  function publish(name, body) {
    const url = new URL(name, 'https://widgets.example.org/').href
    files.set(url, body)
    return { url, integrity: pin(body) }
  }
  const script = async (name) => publish(name, await readFile(join(dirname(widget), name)))
  return {
    files,
    script,
    entry: {
      ...(await script(basename(widget))),
      security_policy: publish('policy.txt', policy),
    },
  }
}

export async function prepareRequest({
  widget,
  imports = [],
  resource = 'queue',
  shareReads,
  images,
  endpoint,
  bearer,
}) {
  const { files, entry, script } = await prepareModule(
    widget,
    'Local test module with access to fixture replies.',
  )
  const manifest = JSON.stringify({
    widget: {
      ...entry,
      imports: await Promise.all(imports.map(script)),
    },
    disclosure: 'full-json',
    images,
  })
  const binding = { integrity: pin(manifest), endpoint, resource }
  return {
    files,
    binding,
    request: { ...binding, manifest },
    grant: {
      ...binding,
      credential: 'queue',
      share_reads: shareReads === true ? true : undefined,
      images_integrity: images ? binding.integrity : undefined,
    },
    bearers: { queue: bearer },
  }
}

export async function prepareWidget(options) {
  const [w, h] = options.size ?? [6, 4]
  const { files, binding, request, grant, bearers } = await prepareRequest(options)
  const panel = {
    id: 'open',
    position: { x: 0, y: 0, w, h },
    type: 'widget-request',
    request_widget: request,
  }
  const settings = {
    caFile: options.caFile,
    prerelease: true,
    viewerApproval: 'public',
    board: { boards: { team: { panels: [panel] } } },
    grants: [grant],
    bearers,
  }
  return { files, settings, binding }
}

export async function publishFiles(page, files) {
  await page.route('https://widgets.example.org/**', (route) => {
    const body = files.get(route.request().url())
    if (body === undefined) return route.abort()
    return route.fulfill({
      body,
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
    })
  })
}

export function previewFetcher(endpoint, bearer, respond, onFailure) {
  return async (url, options) => {
    if (url !== endpoint) return fetch(url, options)
    if (options?.method !== 'POST' || options.headers.authorization !== `Bearer ${bearer}`)
      return new Response(null, { status: 401 })
    const { signal, body } = options
    try {
      const reply = await Promise.race([respond(body), once(signal, 'abort')])
      signal.throwIfAborted()
      return reply instanceof Response ? reply : Response.json(reply)
    } catch (error) {
      if (!signal.aborted) onFailure(error)
      throw error
    }
  }
}
