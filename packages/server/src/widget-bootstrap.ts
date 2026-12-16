import type { Envelope, Panel } from '@ze-great-dashboard/shared'

type Widget = NonNullable<Panel['widget']>
type Subscription = (reading: Envelope) => void | Promise<void>
type Mount = { url: string; config: NonNullable<Widget['config']>; data: Envelope | null }
type Context = Omit<Mount, 'url'> & { container: HTMLElement; onData(callback: Subscription): void }
type Cleanup = () => void
type Module = { render(context: Context): undefined | Cleanup | Promise<undefined | Cleanup> }

async function mount(
  container: HTMLElement,
  listeners: Set<Subscription>,
  { url, config, data }: Mount,
) {
  let blob: Blob
  try {
    const response = await fetch(url, { credentials: 'omit', cache: 'no-store', redirect: 'error' })
    if (!response.ok) return 'download'
    blob = new Blob([await response.arrayBuffer()], { type: 'text/javascript' })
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
    const { render }: Module = await import(source)
    const cleanup = await render({
      container,
      config,
      data,
      onData(callback) {
        listeners.add(callback)
      },
    })
    if (typeof cleanup === 'function') addEventListener('pagehide', cleanup, { once: true })
  } finally {
    URL.revokeObjectURL(source)
  }
}

function connect(start: typeof mount) {
  const container = document.querySelector('main')
  if (parent === window || !container) return
  const { port1: port, port2 } = new MessageChannel()
  const listeners = new Set<Subscription>()
  const fail = port.postMessage.bind(port, 'render', {})
  addEventListener('error', fail)
  addEventListener('unhandledrejection', fail)

  let mounted = false
  port.onmessage = async ({ data }: MessageEvent<Mount | Envelope>) => {
    try {
      if ('url' in data) {
        if (mounted) return fail()
        mounted = true
        const failure = await start(container, listeners, data)
        if (failure) return port.postMessage(failure)
      } else {
        for (const callback of listeners) await callback(data)
      }
      port.postMessage(
        container.childElementCount || container.textContent?.trim() ? 'ready' : 'empty',
      )
    } catch {
      fail()
    }
  }
  parent.postMessage('widget-v2', location.origin, [port2])
}

// Both functions run in an opaque document. Keep dependencies explicit so bundlers may rename them.
export const bootstrap = `(${connect})(${mount})`
