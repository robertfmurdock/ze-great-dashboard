import type { Envelope, Panel } from '@ze-great-dashboard/shared/browser'

export const failures = {
  download: 'Widget download failed (network or CORS)',
  integrity: 'Widget integrity check failed',
  render: 'Widget crashed',
  empty: 'Widget rendered nothing',
  timeout: 'Widget timed out',
  navigation: 'Widget navigated away',
}
export type WidgetFailure = keyof typeof failures
export type WidgetState = WidgetFailure | 'loading' | 'ready'

export function widgetOrigins(widget: NonNullable<Panel['widget']>) {
  return [...new Set([new URL(widget.url).origin, ...(widget.connect ?? [])])]
}

export function startWidget(
  frame: HTMLIFrameElement,
  widget: NonNullable<Panel['widget']>,
  change: (state: WidgetState) => void,
) {
  let port: MessagePort | undefined
  let latest: Envelope | null = null
  let sent: Envelope | null = null
  let busy = true
  let closed = false
  let loaded = false
  let timer = window.setTimeout(() => fail('timeout'), 8000)

  function close() {
    closed = true
    window.clearTimeout(timer)
    window.removeEventListener('message', connect)
    frame.removeEventListener('load', loadedDocument)
    port?.close()
  }
  function fail(reason: WidgetFailure) {
    if (closed) return
    close()
    change(reason)
  }
  function loadedDocument() {
    if (loaded) fail('navigation')
    loaded = true
  }
  function push(data: Envelope | null) {
    latest = data
    if (closed || busy || latest === sent) return
    busy = true
    sent = latest
    port?.postMessage(sent)
    timer = window.setTimeout(() => fail('timeout'), 8000)
  }
  function connect(event: MessageEvent) {
    if (
      event.source !== frame.contentWindow ||
      event.origin !== 'null' ||
      event.data !== 'widget-v1' ||
      !event.ports[0]
    )
      return
    window.removeEventListener('message', connect)
    port = event.ports[0]
    port.onmessage = ({ data }) => {
      if (closed) return
      if (data !== 'ready') {
        if (typeof data === 'string' && Object.hasOwn(failures, data)) fail(data as WidgetFailure)
        return
      }
      window.clearTimeout(timer)
      busy = false
      change('ready')
      push(latest)
    }
    sent = latest
    port.postMessage({ url: widget.url, config: widget.config ?? {}, data: sent })
  }
  const policy = new URLSearchParams({ pin: widget.integrity })
  for (const origin of widgetOrigins(widget)) policy.append('origin', origin)
  window.addEventListener('message', connect)
  frame.addEventListener('load', loadedDocument)
  frame.src = `/widget/v1?${policy}`
  return { close, push }
}
