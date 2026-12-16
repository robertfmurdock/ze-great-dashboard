import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const [, , entry, requests] = process.argv
const { handler } = await import(pathToFileURL(entry))
const responses = []
for (const { path, query = '' } of JSON.parse(requests)) {
  const event = {
    version: '2.0',
    rawPath: path,
    rawQueryString: query,
    headers: { host: 'localhost' },
    requestContext: { http: { method: 'GET', path, sourceIp: '127.0.0.1' } },
  }
  responses.push(await handler(event, {}))
}
// Leave stdout to the packaged runtime's structured diagnostics.
await writeFile('responses.json', JSON.stringify(responses), { flag: 'wx' })
