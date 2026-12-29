import type { DetailReading, Envelope, Panel, SessionWidget } from '@ze-great-dashboard/shared'

type Widget = NonNullable<Panel['widget']>
type Reading = Envelope | DetailReading
type Subscription = (reading: Reading) => void | Promise<void>
type Mount = {
  watch?: boolean
  motionPaused?: boolean
  imports?: SessionWidget['imports']
  url: string
  config: NonNullable<Widget['config']>
  data: Reading | null
}
type Context = Pick<Mount, 'config' | 'data'> & {
  watch?: (body: string, receive: (value: WatchResult) => void) => Cleanup
  onMotionPaused?: (callback: (paused: boolean) => void) => void
  request?: (body: string) => Promise<unknown>
  container: HTMLElement
  onData(callback: Subscription): void
}
type Cleanup = () => void
type Module = { render(context: Context): undefined | Cleanup | Promise<undefined | Cleanup> }

async function mount(
  container: HTMLElement,
  listeners: Set<Subscription>,
  { url, config, data, imports }: Mount,
  exchange: NonNullable<Context['request']>,
  onMotionPaused: Context['onMotionPaused'],
  watch: Context['watch'],
) {
  const pin = container.dataset.pin
  if (!pin) return 'integrity'
  let source = url
  if (imports) {
    const integrity: Record<string, string> = { [url]: pin }
    const aliases: Record<string, string> = Object.create(null)
    for (const file of imports) {
      integrity[file.url] = file.integrity
      if (file.name) aliases[file.name] = file.url
    }
    // Firefox needs the map before the first module, including the bootstrap.
    const map = document.createElement('script')
    map.type = 'importmap'
    map.nonce = document.querySelector('script')?.nonce ?? ''
    map.textContent = JSON.stringify({ imports: aliases, integrity })
    document.head.append(map)
    // Unmapped URLs have no integrity metadata. Require an approved hash independently.
    const policy = document.createElement('meta')
    policy.httpEquiv = 'Content-Security-Policy'
    policy.content = `script-src ${Object.values(integrity)
      .map((hash) => `'${hash}'`)
      .join(' ')}`
    document.head.append(policy)
  } else {
    try {
      const response = await fetch(url, {
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
      })
      if (!response.ok) return 'download'
      source = URL.createObjectURL(
        new Blob([await response.arrayBuffer()], { type: 'text/javascript' }),
      )
    } catch {
      return 'download'
    }
  }
  try {
    if (!imports) {
      try {
        const request = new Request(source, { integrity: pin })
        if (request.integrity !== pin) return 'integrity'
        await fetch(request)
      } catch {
        return 'integrity'
      }
    }
    let widget: Module
    try {
      widget = await import(source)
    } catch {
      return imports ? 'module' : 'render'
    }
    const cleanup = await widget.render({
      container,
      ...(imports ? { request: exchange } : {}),
      ...(imports && watch ? { watch } : {}),
      ...(onMotionPaused ? { onMotionPaused } : {}),
      config,
      data,
      onData(callback) {
        listeners.add(callback)
      },
    })
    if (typeof cleanup === 'function') addEventListener('pagehide', cleanup, { once: true })
  } finally {
    if (!imports) URL.revokeObjectURL(source)
  }
}

function checkOverflow(port: MessagePort) {
  const root = document.documentElement
  if (root.scrollHeight > innerHeight || root.scrollWidth > innerWidth) port.postMessage('overflow')
}

type Reply = { reply: number; failed?: boolean; result?: unknown }
type WatchResult = { state: 'received'; result: unknown } | { state: 'error' }

function requestChannel(port: MessagePort) {
  let sequence = 0
  let subscription: { id: number; receive: (value: WatchResult) => void } | undefined
  const pending = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >()
  return {
    watch(body: string, receive: (value: WatchResult) => void) {
      if (typeof body !== 'string' || typeof receive !== 'function')
        throw new Error('Invalid subscription')
      if (subscription) throw new Error('Stop the previous watch first')
      const id = ++sequence
      subscription = { id, receive }
      port.postMessage({ type: 'watch', id, body })
      return () => {
        if (subscription?.id !== id) return
        subscription = undefined
        port.postMessage({ type: 'unwatch', id })
      }
    },
    reading(id: number, value: WatchResult) {
      if (subscription?.id === id) subscription.receive(value)
    },
    request(body: string) {
      return new Promise<unknown>((resolve, reject) => {
        if (typeof body !== 'string') throw new Error('Invalid request body')
        const id = ++sequence
        port.postMessage({ type: 'request', id, body })
        pending.set(id, { resolve, reject })
      })
    },
    receive({ reply, failed, result }: Reply) {
      const operation = pending.get(reply)
      pending.delete(reply)
      if (failed) operation?.reject(new Error('Request failed'))
      else operation?.resolve(result)
    },
  }
}

function connect(
  start: typeof mount,
  measure: typeof checkOverflow,
  createRequests: typeof requestChannel,
) {
  const container = document.querySelector('main')
  if (parent === window || !container) return
  const { port1: port, port2 } = new MessageChannel()
  const listeners = new Set<Subscription>()
  const fail = port.postMessage.bind(port, 'render', {})
  addEventListener('error', fail)
  addEventListener('unhandledrejection', fail)

  const detail = new URLSearchParams(location.search).get('detail') === '1'
  const requests = createRequests(port)
  let mounted = false
  let paused = false
  const motionListeners = new Set<(paused: boolean) => void>()
  port.onmessage = async ({
    data,
  }: MessageEvent<
    Mount | Reading | Reply | { watchReply: number; value: WatchResult } | { motionPaused: boolean }
  >) => {
    try {
      if ('watchReply' in data) {
        requests.reading(data.watchReply, data.value)
        return
      }
      if ('reply' in data) {
        requests.receive(data)
        return
      }
      if ('url' in data) {
        if (mounted) return fail()
        mounted = true
        if (data.motionPaused !== undefined) {
          paused = data.motionPaused
          port.postMessage('watch-motion')
        }
        const failure = await start(
          container,
          listeners,
          data,
          requests.request,
          data.motionPaused === undefined
            ? undefined
            : (callback) => {
                motionListeners.add(callback)
                callback(paused)
              },
          data.watch ? requests.watch : undefined,
        )
        if (failure) return port.postMessage(failure)
        if (detail || (data.data && 'author' in data.data)) {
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
      } else if ('motionPaused' in data) {
        if (paused === data.motionPaused) return
        paused = data.motionPaused
        for (const callback of motionListeners) callback(paused)
        return
      } else {
        if ((detail || 'author' in data) && !listeners.size) return port.postMessage('unsubscribed')
        for (const callback of listeners) await callback(data)
      }
      port.postMessage(
        container.childElementCount || container.textContent?.trim() ? 'ready' : 'empty',
      )
    } catch {
      fail()
    }
  }
  const images = container.dataset.images
  parent.postMessage(
    detail
      ? 'widget-detail-v1'
      : images
        ? { search: location.search, images: images.split(' ') }
        : 'widget-v2',
    location.origin,
    [port2],
  )
}

// tsx injects a name helper for nested declarations. Only these functions travel to the frame.
export const bootstrap = `(${connect})(${mount}, ${checkOverflow}, ${requestChannel})`
