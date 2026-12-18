import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { build } from 'vite'
export const pin = (bytes) => `sha256-${createHash('sha256').update(bytes).digest('base64')}`
export async function compile(label) {
  const [result] = await build({
    configFile: false,
    logLevel: 'error',
    define: {
      'import.meta.env.LABEL': JSON.stringify(label),
      'import.meta.env.EAGER': false,
      'import.meta.env.OPTIONAL': null,
    },
    build: {
      write: false,
      rolldownOptions: { output: { entryFileNames: '[name]-[hash].js' } },
      lib: { entry: resolve(import.meta.dirname, 'summary.js'), formats: ['es'] },
    },
  })
  const files = new Map(result.output.map((chunk) => [`/${chunk.fileName}`, chunk.code]))
  const path = (name) => `/${result.output.find((chunk) => chunk.name === name).fileName}`
  const entry = path('summary')
  const runtime = path('runtime')
  const chart = path('chart')
  return { files, entry, runtime, chart }
}
export async function listen(handler) {
  const server = createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://127.0.0.1:${server.address().port}` }
}
