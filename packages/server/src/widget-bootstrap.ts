import type { ContributorNames, Envelope, Panel } from '@ze-great-dashboard/shared'

type Widget = NonNullable<Panel['widget']>
type Reading = Envelope | ContributorNames
type Subscription = (reading: Reading) => void | Promise<void>
type Mount = {
  url: string
  config: NonNullable<Widget['config']>
  data: Reading | null
}
type Context = Omit<Mount, 'url'> & {
  container: HTMLElement
  onData(callback: Subscription): void
}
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

function checkOverflow(port: MessagePort) {
  const root = document.documentElement
  if (root.scrollHeight > innerHeight || root.scrollWidth > innerWidth) port.postMessage('overflow')
}

function connect(start: typeof mount, measure: typeof checkOverflow) {
  const container = document.querySelector('main')
  if (parent === window || !container) return
  const { port1: port, port2 } = new MessageChannel()
  const listeners = new Set<Subscription>()
  const fail = port.postMessage.bind(port, 'render', {})
  addEventListener('error', fail)
  addEventListener('unhandledrejection', fail)

  let mounted = false
  port.onmessage = async ({ data }: MessageEvent<Mount | Reading>) => {
    try {
      if ('url' in data) {
        if (mounted) return fail()
        mounted = true
        const failure = await start(container, listeners, data)
        if (failure) return port.postMessage(failure)
        if (data.data && 'author' in data.data) {
          const checkSize = measure.bind(null, port)
          new ResizeObserver(checkSize).observe(container)
          addEventListener('resize', checkSize)
          new MutationObserver(checkSize).observe(container, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
          })
          checkSize()
        }
      } else {
        if ('author' in data && !listeners.size) return port.postMessage('unsubscribed')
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

// tsx injects a name helper for nested declarations. Only these functions travel to the frame.
export const bootstrap = `(${connect})(${mount}, ${checkOverflow})`
