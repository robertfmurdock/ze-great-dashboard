import { createHash, randomBytes } from 'node:crypto'
import { widgetIntegritySchema, widgetOriginSchema } from '@ze-great-dashboard/shared'
import type { Context } from 'hono'
import { bootstrap } from './widget-bootstrap.ts'

export function widgetFrame(c: Context) {
  const origins = c.req.queries('origin') ?? []
  const isolated = c.req.query('isolated') === '1'
  const pin = widgetIntegritySchema.safeParse(c.req.query('pin'))
  if (
    !pin.success ||
    (isolated ? origins.length !== 0 : !origins.length) ||
    origins.length > 17 ||
    origins.some((origin) => !widgetOriginSchema.safeParse(origin).success)
  )
    return c.text('Invalid widget policy', 400)

  const nonce = isolated ? randomBytes(18).toString('base64') : ''
  c.header('Cache-Control', 'no-store')
  c.header('Referrer-Policy', 'no-referrer')
  const policy = [
    'sandbox allow-scripts',
    "frame-ancestors 'self'",
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "worker-src 'none'",
    "style-src 'unsafe-inline'",
    `script-src 'sha256-${scriptHash}' blob:${nonce ? ` 'nonce-${nonce}'` : ''}`,
    ['connect-src blob:', ...origins].join(' '),
  ].join('; ')
  // CSP policies intersect. The first checks inline hashes and nonces. The second
  // allows only blob URLs for external scripts, even with a valid nonce.
  c.header(
    'Content-Security-Policy',
    isolated ? `${policy}, script-src blob: 'unsafe-inline'` : policy,
  )
  return c.html(
    `<!doctype html><html><head><meta charset="utf-8"><title>Remote view</title></head><body style="margin:0;color:white"><main data-pin="${pin.data}"></main><script type="module" nonce="${nonce}">${bootstrap}</script></body></html>`,
  )
}

const scriptHash = createHash('sha256').update(bootstrap).digest('base64')
