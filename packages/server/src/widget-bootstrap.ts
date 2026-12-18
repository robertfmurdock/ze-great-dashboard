import type { ContributorNames, Envelope, Panel } from '@ze-great-dashboard/shared'

type Widget = NonNullable<Panel['widget']>
type Reading = Envelope | ContributorNames
type Subscription = (reading: Reading) => void | Promise<void>
type Mount = {
  url: string
  dependencies?: { name: string; integrity: string; bytes: ArrayBuffer }[]
  moduleBytes?: ArrayBuffer
  config: NonNullable<Widget['config']>
  data: Reading | null
}
type Context = Omit<Mount, 'url' | 'moduleBytes' | 'dependencies'> & {
  request?: (body: string) => Promise<unknown>
  container: HTMLElement
  onData(callback: Subscription): void
}
type Cleanup = () => void
type Module = { render(context: Context): undefined | Cleanup | Promise<undefined | Cleanup> }

async function verifyModule(sources: string[], blob: Blob, pin: string | undefined) {
  const source = URL.createObjectURL(blob)
  sources.push(source)
  const request = new Request(source, { integrity: pin })
  if (!pin || request.integrity !== pin) throw Error('Invalid pin')
  await fetch(request)
  return source
}

async function mount(
  verify: typeof verifyModule,
  container: HTMLElement,
  listeners: Set<Subscription>,
  { url, config, data, moduleBytes, dependencies }: Mount,
  exchange: NonNullable<Context['request']>,
) {
  let blob: Blob
  try {
    let bytes = moduleBytes
    if (!bytes) {
      const response = await fetch(url, {
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
      })
      if (!response.ok) return 'download'
      bytes = await response.arrayBuffer()
    }
    blob = new Blob([bytes], { type: 'text/javascript' })
  } catch {
    return 'download'
  }
  const sources: string[] = []
  try {
    let source: string
    const imports: Record<string, string> = Object.create(null)
    try {
      source = await verify(sources, blob, container.dataset.pin)
      for (const file of dependencies ?? []) {
        imports[file.name] = await verify(
          sources,
          new Blob([file.bytes], { type: 'text/javascript' }),
          file.integrity,
        )
      }
    } catch {
      return 'integrity'
    }
    if (dependencies?.length) {
      const map = document.createElement('script')
      map.type = 'importmap'
      map.nonce = document.querySelector('script')?.nonce ?? ''
      map.textContent = JSON.stringify({ imports })
      document.head.append(map)
    }
    // A nonce could also authorize an external script. Restrict execution before handing over control.
    if (moduleBytes) {
      const policy = document.createElement('meta')
      policy.httpEquiv = 'Content-Security-Policy'
      policy.content = 'script-src blob:'
      document.head.append(policy)
    }
    const { render }: Module = await import(source)
    const cleanup = await render({
      container,
      ...(moduleBytes ? { request: exchange } : {}),
      config,
      data,
      onData(callback) {
        listeners.add(callback)
      },
    })
    if (typeof cleanup === 'function') addEventListener('pagehide', cleanup, { once: true })
  } finally {
    for (const source of sources) URL.revokeObjectURL(source)
  }
}

function checkOverflow(port: MessagePort) {
  const root = document.documentElement
  if (root.scrollHeight > innerHeight || root.scrollWidth > innerWidth) port.postMessage('overflow')
}

type Reply = { reply: number; failed?: boolean; result?: unknown }

function requestChannel(port: MessagePort) {
  let sequence = 0
  const pending = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >()
  return {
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
  verify: typeof verifyModule,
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

  const requests = createRequests(port)
  let mounted = false
  port.onmessage = async ({ data }: MessageEvent<Mount | Reading | Reply>) => {
    try {
      if ('reply' in data) {
        requests.receive(data)
        return
      }
      if ('url' in data) {
        if (mounted) return fail()
        mounted = true
        const failure = await start(verify, container, listeners, data, requests.request)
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
export const bootstrap = `(${connect})(${mount}, ${verifyModule}, ${checkOverflow}, ${requestChannel})`
