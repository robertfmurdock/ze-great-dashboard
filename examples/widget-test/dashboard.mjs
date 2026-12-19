import { fork } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { text } from 'node:stream/consumers'
import { localApi, prepareWidget, publishFiles } from './fixture.mjs'

export async function startDashboard({ caFile, ...settings }) {
  const child = fork(new URL('./host.mjs', import.meta.url), {
    cwd: new URL('../client/', import.meta.url),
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
  await use(async ({ widget, imports, size, respond }) => {
    const bearer = randomUUID()
    const { origin, caFile } = await localApi(resources, async (req, res) => {
      if (req.headers.authorization !== `Bearer ${bearer}`) return res.writeHead(401).end()
      try {
        const reply = await respond(await text(req))
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify(reply))
      } catch {
        res.writeHead(500).end()
      }
    })
    const { settings, files } = await prepareWidget({
      widget,
      imports,
      size,
      bearer,
      caFile,
      endpoint: `${origin}/queue`,
    })
    await publishFiles(page, files)
    const host = resources.use(await startDashboard(settings))
    await page.goto(host.url)
    return page.frameLocator('iframe')
  })
}
