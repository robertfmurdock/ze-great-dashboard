import { fork } from 'node:child_process'
import { once } from 'node:events'
import { resolve } from 'node:path'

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
