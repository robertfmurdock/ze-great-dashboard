import { createHash, randomBytes } from 'node:crypto'
import {
  maxWidgetScriptOrigins,
  widgetIntegritySchema,
  widgetOriginSchema,
} from '@ze-great-dashboard/shared'
import type { Context } from 'hono'
import { bootstrap } from './widget-bootstrap.ts'

export function createWidgetFrame(
  frameImages?: (binding: string | undefined, pin: string, origins: string[]) => string[],
) {
  return (c: Context) => {
    const origins = c.req.queries('origin') ?? []
    const isolated = c.req.query('isolated') === '1'
    const pin = widgetIntegritySchema.safeParse(c.req.query('pin'))
    if (
      !pin.success ||
      !origins.length ||
      origins.length > maxWidgetScriptOrigins ||
      origins.some((origin) => !widgetOriginSchema.safeParse(origin).success)
    )
      return c.text('Invalid widget policy', 400)

    const images = isolated ? (frameImages?.(c.req.query('binding'), pin.data, origins) ?? []) : []
    const nonce = isolated ? randomBytes(18).toString('base64') : ''
    c.header('Cache-Control', 'no-store')
    c.header('Referrer-Policy', 'no-referrer')
    const policy = [
      ...(images.length ? [`img-src ${images.join(' ')}`] : []),
      'sandbox allow-scripts',
      "frame-ancestors 'self'",
      "default-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "worker-src 'none'",
      "style-src 'unsafe-inline'",
      isolated ? `script-src 'nonce-${nonce}' https:` : `script-src 'sha256-${scriptHash}' blob:`,
      isolated ? "connect-src 'none'" : ['connect-src blob:', ...origins].join(' '),
    ].join('; ')
    // Keep publisher restrictions independent of the bootstrap nonce and module hashes.
    c.header(
      'Content-Security-Policy',
      isolated ? `${policy}, script-src 'unsafe-inline' ${origins.join(' ')}` : policy,
    )
    return c.html(
      `<!doctype html><html><head><meta charset="utf-8"><title>Remote view</title></head><body style="margin:0;color:white"><main data-images="${images.join(' ')}" data-pin="${pin.data}"></main><script ${isolated ? '' : 'type="module"'} nonce="${nonce}">${bootstrap}</script></body></html>`,
    )
  }
}
export const widgetFrame = createWidgetFrame()
const scriptHash = createHash('sha256').update(bootstrap).digest('base64')
