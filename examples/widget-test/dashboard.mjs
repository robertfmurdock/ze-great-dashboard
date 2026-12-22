import { fork } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { prepareWidget, previewFetcher, publishFiles } from './fixture.mjs'

export async function startDashboard({ caFile, ...settings }) {
  const child = fork(new URL('./host.mjs', import.meta.url), {
    env: caFile ? { NODE_EXTRA_CA_CERTS: resolve(caFile) } : {},
    execArgv: [],
    silent: true,
  })
  child.stdout.resume()
  child.stderr.resume()
  const closed = once(child, 'close')
  const close = async () => {
    child.kill()
    await closed
  }
  try {
    const ready = once(child, 'message', { signal: AbortSignal.timeout(30000) })
    child.send(settings)
    const [result] = await Promise.race([ready, closed])
    if (!result?.url)
      throw Error(`Dashboard failed to start (${result?.error ?? 'process exited'})`)
    return { url: result.url, close, [Symbol.asyncDispose]: close }
  } catch (error) {
    await close()
    throw error
  }
}

export async function showWidget({ page }, use) {
  await using resources = new AsyncDisposableStack()
  // The proxy translates upstream exceptions into unavailable readings. Preserve
  // the original fixture error for Playwright after all listeners have closed.
  let failure
  resources.defer(() => {
    if (failure) throw failure.error
  })
  await use(async ({ widget, imports, size, resource, respond }) => {
    const bearer = randomUUID()
    const endpoint = 'https://service.invalid/queue'
    const { settings, files } = await prepareWidget({
      widget,
      imports,
      size,
      resource,
      bearer,
      endpoint,
    })
    await publishFiles(page, files)
    const { serveDashboard } = await import('./host.mjs')
    const fetcher = previewFetcher(endpoint, bearer, respond, (error) => {
      failure ??= { error }
    })
    const url = await serveDashboard(resources, settings, fetcher)
    await page.goto(url)
    return page.frameLocator('iframe')
  })
}
