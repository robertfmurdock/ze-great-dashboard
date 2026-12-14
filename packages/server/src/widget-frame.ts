import { createHash } from 'node:crypto'
import { widgetIntegritySchema, widgetOriginSchema } from '@ze-great-dashboard/shared'
import type { Context } from 'hono'

export function widgetFrame(c: Context) {
  const origins = c.req.queries('origin') ?? []
  const pin = widgetIntegritySchema.safeParse(c.req.query('pin'))
  if (
    !pin.success ||
    !origins.length ||
    origins.length > 17 ||
    origins.some((origin) => !widgetOriginSchema.safeParse(origin).success)
  )
    return c.text('Invalid widget policy', 400)

  c.header('Cache-Control', 'no-store')
  c.header('Referrer-Policy', 'no-referrer')
  c.header(
    'Content-Security-Policy',
    [
      'sandbox allow-scripts',
      "frame-ancestors 'self'",
      "default-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "worker-src 'none'",
      "style-src 'unsafe-inline'",
      `script-src 'sha256-${scriptHash}' blob:`,
      `connect-src blob: ${origins.join(' ')}`,
    ].join('; '),
  )
  return c.html(
    `<!doctype html><html><head><meta charset="utf-8"><title>Remote view</title></head><body style="margin:0;color:white"><main data-pin="${pin.data}"></main><script type="module">${bootstrap}</script></body></html>`,
  )
}

// A self-contained document in both the container and Lambda bundles. The digest is restricted to the SHA-256 alphabet.
const bootstrap = `
if (parent !== window) {
  const { port1: port, port2 } = new MessageChannel()
  const container = document.querySelector('main')
  const listeners = new Set()
  const report = status => port.postMessage(status)
  const fail = () => report('render')
  addEventListener('error', fail)
  addEventListener('unhandledrejection', fail)

  async function mount({url, config, data}) {
    let blob
    try {
      const response = await fetch(url, { credentials: 'omit', redirect: 'error' })
      if (!response.ok) return 'download'
      blob = new Blob([await response.arrayBuffer()], {type:'text/javascript'})
    } catch {
      return 'download'
    }
    const source = URL.createObjectURL(blob)
    try {
      // SRI checks the same immutable bytes that import will execute, without a second network read.
      try {
        const pin = container.dataset.pin
        const request = new Request(source, { integrity: pin })
        if (!pin || request.integrity !== pin) return 'integrity'
        await fetch(request)
      } catch {
        return 'integrity'
      }
      const { render } = await import(source)
      const cleanup = await render({container, config, data, onData: callback => listeners.add(callback)})
      if (typeof cleanup === 'function') addEventListener('pagehide', cleanup, {once:true})
    } finally {
      URL.revokeObjectURL(source)
    }
  }

  let mounted = false
  port.onmessage = async ({data}) => {
    try {
      if (!mounted) {
        mounted = true
        const failure = await mount(data)
        if (failure) return report(failure)
      } else {
        for (const callback of listeners) await callback(data)
      }
      report(container.childElementCount || container.textContent.trim() ? 'ready' : 'empty')
    } catch {
      fail()
    }
  }
  parent.postMessage('widget-v1', location.origin, [port2])
}
`
const scriptHash = createHash('sha256').update(bootstrap).digest('base64')
