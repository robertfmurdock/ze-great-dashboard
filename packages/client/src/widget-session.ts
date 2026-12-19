import {
  type ContributorNames,
  type Envelope,
  type Panel,
  requestPublishers,
  type SessionWidget,
} from '@ze-great-dashboard/shared/browser'

import { readPolicy } from './widget-policy.ts'

export const failures = {
  missingPolicy: 'Widget policy missing. Update the board and server.',
  policyDownload: 'Widget policy download failed (network, redirect or CORS)',
  policySize: 'Widget policy exceeds 64 KiB',
  policyText: 'Widget policy must be nonempty UTF-8 text',
  policyIntegrity: 'Widget policy integrity check failed',
  policyTimeout: 'Widget policy timed out',
  download: 'Widget download failed (network or CORS)',
  integrity: 'Widget integrity check failed',
  module: 'Widget module unavailable (network, browser support or integrity)',
  render: 'Widget crashed',
  unsubscribed: 'Widget cannot update',
  overflow: 'Widget exceeds its space',
  empty: 'Widget rendered nothing',
  timeout: 'Widget timed out',
  navigation: 'Widget navigated away',
}
export type WidgetFailure = keyof typeof failures
export type WidgetEvidence =
  | { state: 'loading'; policy?: string; failure?: never }
  | { state: 'ready'; imageOrigins?: string[]; policy: string; failure?: never }
  | { state: 'failed'; policy: string | undefined; failure: WidgetFailure }

export function widgetOrigins(widget: NonNullable<Panel['widget']>) {
  return [...new Set([new URL(widget.url).origin, ...(widget.connect ?? [])])]
}

export function startWidget<T extends Envelope | ContributorNames = Envelope>(
  frame: HTMLIFrameElement,
  widget: SessionWidget,
  change: (evidence: WidgetEvidence) => void,
  exchange?: (body: string, signal: AbortSignal) => Promise<unknown>,
) {
  let expectedSearch = ''
  let port: MessagePort | undefined
  let latest: T | null = null
  let sent: T | null = null
  let busy = true
  let closed = false
  let loaded = false
  const controller = new AbortController()
  let verified: string | undefined
  let timer = window.setTimeout(() => fail('policyTimeout'), 8000)

  function close() {
    closed = true
    controller.abort()
    window.clearTimeout(timer)
    window.removeEventListener('message', connect)
    frame.removeEventListener('load', loadedDocument)
    port?.close()
  }
  function fail(reason: WidgetFailure) {
    if (closed) return
    close()
    change({ state: 'failed', failure: reason, policy: verified })
  }
  function loadedDocument() {
    if (loaded) fail('navigation')
    loaded = true
  }
  function push(data: T | null) {
    latest = data
    if (closed || busy || latest === sent) return
    busy = true
    if (verified && latest && 'author' in latest) change({ state: 'loading', policy: verified })
    sent = latest
    port?.postMessage(sent)
    timer = window.setTimeout(() => fail('timeout'), 8000)
  }
  function connect(event: MessageEvent) {
    const policy = verified
    if (
      !policy ||
      event.source !== frame.contentWindow ||
      event.origin !== 'null' ||
      !event.ports[0]
    )
      return
    // An image-enabled frame must answer from the exact URL this session requested.
    if (event.data !== 'widget-v2') {
      if (!Array.isArray(event.data?.images)) return
      if (!widget.imageBinding || event.data.search !== expectedSearch) return fail('navigation')
    }
    window.removeEventListener('message', connect)
    const ready: WidgetEvidence = { state: 'ready', imageOrigins: event.data.images ?? [], policy }
    port = event.ports[0]
    port.onmessage = ({ data }) => {
      if (closed) return
      if (
        exchange &&
        data?.type === 'request' &&
        Number.isSafeInteger(data.id) &&
        typeof data.body === 'string'
      ) {
        const { id, body } = data
        void exchange(body, controller.signal).then(
          (result) => {
            if (!closed) port?.postMessage({ reply: id, result })
          },
          () => {
            if (!closed) port?.postMessage({ reply: id, failed: true })
          },
        )
        return
      }
      if (data !== 'ready') {
        if (typeof data === 'string' && Object.hasOwn(failures, data)) fail(data as WidgetFailure)
        return
      }
      window.clearTimeout(timer)
      busy = false
      if (latest === sent) change(ready)
      else push(latest)
    }
    sent = latest
    port.postMessage({
      url: widget.url,
      imports: exchange ? (widget.imports ?? []) : undefined,
      config: widget.config ?? {},
      data: sent,
    })
  }
  void readPolicy(widget.security_policy, controller.signal).then(
    async (result) => {
      if (closed) return
      if (typeof result === 'string') return fail(result)
      verified = result.text
      change({ state: 'loading', policy: verified })
      window.clearTimeout(timer)
      timer = window.setTimeout(() => fail('timeout'), 8000)
      const frameParams = new URLSearchParams({ pin: widget.integrity })
      if (exchange) frameParams.set('isolated', '1')
      if (exchange && widget.imageBinding)
        frameParams.set('binding', JSON.stringify(widget.imageBinding))
      const origins = exchange ? requestPublishers(widget) : widgetOrigins(widget)
      for (const origin of origins) frameParams.append('origin', origin)
      window.addEventListener('message', connect)
      frame.addEventListener('load', loadedDocument)
      expectedSearch = `?${frameParams}`
      frame.src = `/widget/v2${expectedSearch}`
    },
    () => fail('policyDownload'),
  )
  return { close, push }
}
