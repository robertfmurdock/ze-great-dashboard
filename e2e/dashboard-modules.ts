import type { Page, Request, Response } from '@playwright/test'

// One worker, one cold document. Keep only decoded bytes, never browser objects.
const modules = new Map<string, Buffer>()
const origin = 'https://esm.sh/'

function moduleKey(page: Page, request: Request) {
  const agent = request.headers()['user-agent']
  if (
    !agent ||
    !request.url().startsWith(origin) ||
    request.method() !== 'GET' ||
    request.resourceType() !== 'script' ||
    request.frame() !== page.mainFrame()
  ) {
    return
  }
  return JSON.stringify([request.url(), agent])
}

// Match the observed CDN contract exactly. A change costs a miss until reviewed.
export function canShareModule(headers: Record<string, string>) {
  const vary = headers.vary?.toLowerCase()
  return (
    headers['cache-control'] === 'public, max-age=31536000, immutable' &&
    headers['access-control-allow-origin'] === '*' &&
    headers['content-type'] === 'application/javascript; charset=utf-8' &&
    !headers['set-cookie'] &&
    (!vary || vary === 'user-agent' || vary === 'accept-encoding')
  )
}

export async function reuseDashboardModules(page: Page) {
  if (!modules.size) {
    const capture = async (response: Response) => {
      const key = moduleKey(page, response.request())
      if (!key || response.status() !== 200) return
      try {
        if (canShareModule(await response.allHeaders())) modules.set(key, await response.body())
      } catch {
        // A cancelled load leaves a cache miss.
      }
    }
    page.on('response', capture)
    page.once('load', () => page.off('response', capture))
    return
  }

  await page.route(`${origin}**`, (route) => {
    const key = moduleKey(page, route.request())
    const body = key && modules.get(key)
    if (!body) return route.fallback()
    return route.fulfill({
      body,
      contentType: 'application/javascript; charset=utf-8',
      headers: { 'access-control-allow-origin': '*' },
    })
  })
}
