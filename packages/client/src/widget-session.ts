import {
  type DetailReading,
  type DisplayGrant,
  type Envelope,
  type Panel,
  requestPublishers,
  type SessionWidget,
} from '@ze-great-dashboard/shared/browser'

import { readPolicy } from './widget-policy.ts'
import type { Watch } from './widget-reads.ts'

export const failures = {
  pageCheck: 'Page verification failed (HTML integrity, redirect, network or CORS)',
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
  | { state: 'too-small'; failure?: never; policy?: never }
  | { state: 'loading'; policy?: string; failure?: never }
  | { state: 'ready'; imageOrigins?: string[]; policy: string | undefined; failure?: never }
  | { state: 'failed'; policy: string | undefined; failure: WidgetFailure }

export function widgetOrigins(widget: NonNullable<Panel['widget']>) {
  return [...new Set([new URL(widget.url).origin, ...(widget.connect ?? [])])]
}

function moduleFrameSearch(widget: SessionWidget, isolated: boolean, detail: boolean) {
  const params = new URLSearchParams({ pin: widget.integrity })
  if (detail) params.set('detail', '1')
  if (isolated) params.set('isolated', '1')
  if (isolated && widget.imageBinding) params.set('binding', JSON.stringify(widget.imageBinding))
  const origins = isolated ? requestPublishers(widget) : widgetOrigins(widget)
  for (const origin of origins) params.append('origin', origin)
  return `?${params}`
}

// This checks a separate download. The publisher still controls the navigation.
async function verifyPage(url: string, integrity: string, signal: AbortSignal) {
  const response = await fetch(url, {
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    integrity,
    signal,
  })
  if (!response.ok) return false
  await response.arrayBuffer()
  return true
}

function sameCredits(a: Envelope | DetailReading | null, b: Envelope | DetailReading | null) {
  if (!a || !b || !('author' in a) || !('author' in b)) return false
  const names = a.coAuthors
  const next = b.coAuthors
  return (
    a.author === b.author &&
    names !== undefined &&
    next !== undefined &&
    names.length === next.length &&
    names.every((name, index) => name === next[index])
  )
}

export function startWidget<T extends Envelope | DetailReading = Envelope>(
  frame: HTMLIFrameElement,
  widget: SessionWidget | (DisplayGrant & { mode: 'page' }),
  change: (evidence: WidgetEvidence) => void,
  exchange?: (body: string, signal: AbortSignal) => Promise<unknown>,
  { detail, contributors } = { detail: false, contributors: false },
  watch?: Watch,
) {
  let subscription: { id: number; stop: () => void } | undefined
  const pageOrigin = widget.mode === 'page' ? new URL(widget.url).origin : undefined
  const display = 'display_only' in widget
  const expectedSearch =
    widget.mode === 'page' ? undefined : moduleFrameSearch(widget, Boolean(exchange), detail)
  let port: MessagePort | undefined
  let motionPaused = false
  let watchingMotion = false
  function setMotionPaused(paused: boolean) {
    if (closed || !exchange || paused === motionPaused) return
    motionPaused = paused
    if (watchingMotion) port?.postMessage({ motionPaused })
  }
  let latest: T | null = null
  let sent: T | null = null
  let busy = true
  let closed = false
  let loaded = false
  const controller = new AbortController()
  let verified: string | undefined
  let timer: number | undefined

  function close() {
    closed = true
    controller.abort()
    subscription?.stop()
    subscription = undefined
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
    if (!closed && display) {
      // Cross-origin load also fires for blocked documents. Never assert app readiness.
      window.clearTimeout(timer)
      change({ state: 'ready', policy: verified })
    }
  }
  function push(data: T | null) {
    if (latest === data || (contributors && sameCredits(latest, data))) return
    latest = data
    sendLatest()
  }
  function sendLatest() {
    if (closed || busy || latest === sent) return
    busy = true
    if (verified && latest && (detail || 'author' in latest))
      change({ state: 'loading', policy: verified })
    sent = latest
    port?.postMessage(sent)
    timer = window.setTimeout(() => fail('timeout'), 8000)
  }
  function connect(event: MessageEvent) {
    if (display) return
    const policy = verified
    if (
      !policy ||
      event.source !== frame.contentWindow ||
      event.origin !== (pageOrigin ?? 'null') ||
      !event.ports[0]
    )
      return
    if (pageOrigin) {
      if (event.data !== 'widget-page-v1') return
    } else if (detail) {
      if (event.data !== 'widget-detail-v1') return fail('navigation')
    } else if (event.data !== 'widget-v2') {
      if (!Array.isArray(event.data?.images)) return
      // An image-enabled frame must answer from the exact URL this session requested.
      if (!widget.imageBinding || event.data.search !== expectedSearch) return fail('navigation')
    }
    window.removeEventListener('message', connect)
    const ready: WidgetEvidence = { state: 'ready', imageOrigins: event.data.images ?? [], policy }
    port = event.ports[0]
    port.onmessage = ({ data }) => {
      if (closed) return
      if (exchange && data === 'watch-motion') {
        // Replay changes between the greeting and subscription.
        watchingMotion = true
        port?.postMessage({ motionPaused })
        return
      }
      if (watch && !pageOrigin && exchange && Number.isSafeInteger(data?.id)) {
        const { id, body } = data
        if (data.type === 'watch' && typeof body === 'string' && !subscription) {
          subscription = {
            id,
            stop: watch(body, (value) => port?.postMessage({ watchReply: id, value })),
          }
          return
        }
        if (data.type === 'unwatch' && subscription?.id === id) {
          subscription?.stop()
          subscription = undefined
          return
        }
      }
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
      else sendLatest()
    }
    sent = latest
    const motion = exchange ? { motionPaused } : {}
    if (pageOrigin) return port.postMessage({ resource: widget.config?.resource, ...motion })
    port.postMessage({
      ...motion,
      ...(watch ? { watch: true } : {}),
      url: widget.url,
      imports: exchange ? (widget.imports ?? []) : undefined,
      config: widget.config ?? {},
      data: sent,
    })
  }
  async function launch() {
    const { signal } = controller
    if (!display) {
      timer = window.setTimeout(() => fail('policyTimeout'), 8000)
      const result = await readPolicy(widget.security_policy, signal).catch(
        () => 'policyDownload' as const,
      )
      if (closed) return
      if (typeof result === 'string') return fail(result)
      verified = result.text
      change({ state: 'loading', policy: verified })
      window.clearTimeout(timer)
    }
    timer = window.setTimeout(() => fail('timeout'), 8000)
    if (pageOrigin && (!display || widget.integrity !== undefined)) {
      if (
        !widget.integrity ||
        !(await verifyPage(widget.url, widget.integrity, signal).catch(() => false))
      )
        return fail('pageCheck')
    }
    if (closed) return
    const url = pageOrigin ? widget.url : `/widget/v2${expectedSearch}`
    if (!display) window.addEventListener('message', connect)
    frame.addEventListener('load', loadedDocument)
    frame.src = url
  }
  void launch()
  return { close, push, setMotionPaused }
}
