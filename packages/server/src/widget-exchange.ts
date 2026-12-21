import type { AuthorizedWidgetCall } from './allowlist.ts'
import type { Fetcher } from './template.ts'

export async function boundedJson(body: ReadableStream<Uint8Array> | null, limit: number) {
  if (!body) throw new Error('Missing body')
  const reader = body.getReader()
  const bytes = new Uint8Array(limit)
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (size + value.length > limit) {
      void reader.cancel().catch(() => {})
      throw new Error('Body too large')
    }
    bytes.set(value, size)
    size += value.length
  }
  return JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)),
  ) as unknown
}

// Per dashboard instance, shared across viewers and grants.
export function widgetExchange(fetcher: Fetcher) {
  let active = 0
  const starts: number[] = []
  return async ({ url, body, token }: AuthorizedWidgetCall) => {
    const now = Date.now()
    while (starts[0] !== undefined && starts[0] <= now - 60000) starts.shift()
    if (active >= 4 || starts.length >= 60) return { state: 'error', reason: 'busy' }
    starts.push(now)
    active++
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5000)
    try {
      const response = await fetcher(url, {
        method: 'POST',
        redirect: 'error',
        signal: controller.signal,
        body,
        headers: {
          ...(token === null ? {} : { authorization: `Bearer ${token}` }),
          'content-type': 'application/json',
          accept: 'application/json',
        },
      })
      if (!response.ok) throw new Error('Upstream failure')
      const result = await boundedJson(response.body, 256 * 1024)
      return { state: 'received', result }
    } catch {
      controller.abort()
      return { state: 'error', reason: 'unavailable' }
    } finally {
      clearTimeout(timer)
      active--
    }
  }
}
