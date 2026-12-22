import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { stubDashboard } from './client-support.ts'

test.use({
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})

const digest = (body: string) => `sha256-${createHash('sha256').update(body).digest('base64')}`
const origin = 'https://widgets.example.org'
const headers = { 'access-control-allow-origin': '*' }

async function serveExamples(page: Page) {
  for (const file of ['motion.html', 'motion.mjs', 'page-motion.mjs']) {
    await page.route(`${origin}/${file}`, (route) =>
      route.fulfill({ headers, path: `examples/widgets/${file}` }),
    )
  }
}

async function board(page: Page, mode: 'page' | 'module') {
  const entry = mode === 'page' ? 'motion.html' : 'motion.mjs'
  const source = readFileSync(`examples/widgets/${entry}`, 'utf8')
  await page.route('**/api/boards/requests', async (route) => {
    const [panel] = (await (await route.fetch()).json()).panels
    const binding = panel.request_widget
    const manifest = JSON.parse(binding.manifest)
    if (mode === 'page') {
      manifest.widget.mode = 'page'
      binding.pageApproved = true
    }
    manifest.widget.url = `${origin}/${entry}`
    manifest.widget.integrity = digest(source)
    binding.manifest = JSON.stringify(manifest)
    binding.integrity = digest(binding.manifest)
    await route.fulfill({ json: { panels: [panel] } })
  })
  const policy = Promise.withResolvers<void>()
  await page.route(`${origin}/incidents.txt`, async (route) => {
    await policy.promise
    await route.fulfill({ headers, path: 'examples/widgets/incidents.txt' })
  })
  await serveExamples(page)
  const reply = Promise.withResolvers<void>()
  const pending = Promise.withResolvers<void>()
  let calls = 0
  await page.route('**/api/widget/requests/checkout', async (route) => {
    calls++
    pending.resolve()
    await reply.promise
    await route.fulfill({ json: { state: 'received', result: { count: 4 } } })
  })
  await page.goto('/boards/requests')
  const frame = page.frameLocator('iframe')
  const marker = frame.getByText('◆')
  const toggle = () => page.getByRole('button', { name: 'Pause motion' }).click()
  const position = () => marker.evaluate((el) => (el as HTMLElement).style.transform)
  const still = () =>
    marker.evaluate(async (el) => {
      const start = (el as HTMLElement).style.transform
      for (let i = 0; i < 4; i++) {
        await new Promise(requestAnimationFrame)
        if (start !== (el as HTMLElement).style.transform) return false
      }
      return true
    })
  return {
    policy,
    pending: pending.promise,
    reply,
    frame,
    marker,
    toggle,
    position,
    still,
    calls: () => calls,
  }
}

for (const mode of ['page', 'module'] as const) {
  test.describe(`motion in a request ${mode}`, () => {
    test('pause during verification prevents even the first step', ({ page }) =>
      mint({
        setup: async () => {
          await page.setViewportSize({ width: 390, height: 844 })
          const widget = await board(page, mode)
          await page.getByText('Loading widget', { exact: false }).waitFor()
          await widget.toggle()
          return widget
        },
        exercise: ({ policy }) => policy.resolve(),
        verify: async (_, widget) => {
          await expect(widget.marker).toBeVisible()
          expect(await widget.still()).toBe(true)
          expect(await widget.position()).toBe('')
          await expect(widget.frame.getByRole('button')).toHaveCount(0)
          widget.reply.resolve()
          await expect(widget.frame.getByRole('status')).toHaveText('Incidents: 4')
        },
      }))
    test('pause preserves a pending reading and position until both constraints clear', ({
      page,
    }) =>
      mint({
        setup: async () => {
          const widget = await board(page, mode)
          await page.setViewportSize({ width: 1920, height: 1080 })
          widget.policy.resolve()
          await widget.pending
          await widget.marker.waitFor()
          await widget.frame.locator('[style*=translateX]').waitFor()
          return widget
        },
        exercise: ({ toggle }) => toggle(),
        verify: async (_, widget) => {
          await expect.poll(widget.still).toBe(true)
          const stopped = await widget.position()
          widget.reply.resolve()
          await expect(widget.frame.getByRole('status')).toHaveText('Incidents: 4')
          await expect(widget.frame.getByRole('button')).toHaveCount(0)
          await page.emulateMedia({ reducedMotion: 'reduce' })
          expect(await widget.still()).toBe(true)
          await page.emulateMedia({ reducedMotion: 'no-preference' })
          expect(await widget.still()).toBe(true)
          await page.emulateMedia({ reducedMotion: 'reduce' })
          expect(await widget.still()).toBe(true)
          await widget.toggle()
          expect(await widget.still()).toBe(true)
          expect(await widget.position()).toBe(stopped)
          const next = await widget.marker.evaluateHandle((el) => {
            const step = new Promise<string>((resolve) => {
              const observer = new MutationObserver(() => {
                observer.disconnect()
                resolve((el as HTMLElement).style.transform)
              })
              observer.observe(el, { attributes: true, attributeFilter: ['style'] })
            })
            return { step }
          })
          await page.emulateMedia({ reducedMotion: 'no-preference' })
          await expect.poll(widget.position).not.toBe(stopped)
          const previous = Number(stopped.match(/\d+/)?.[0])
          expect(await next.evaluate(({ step }) => step)).toBe(
            `translateX(${(previous + 1) % 100}px)`,
          )
          expect(widget.calls()).toBe(1)
        },
      }))
  })
}

test('a resource-only host leaves the page its own pause control and delivers the reading', ({
  page,
}) =>
  mint({
    setup: async () => {
      await serveExamples(page)
      await page.goto('/api/client')
      await page.setContent('<body></body>')
      await page.evaluate((origin) => {
        window.addEventListener('message', (event) => {
          if (event.origin !== origin || event.data !== 'widget-page-v1') return
          const [port] = event.ports
          port.onmessage = ({ data }) => {
            if (data.type === 'request') port.postMessage({ reply: data.id, result: { count: 7 } })
          }
          port.postMessage({ resource: 'checkout' })
        })
        document.body.appendChild(document.createElement('iframe')).src = `${origin}/motion.html`
      }, origin)
      const frame = page.frameLocator('iframe')
      return { frame, button: frame.getByRole('button', { name: 'Pause motion' }) }
    },
    exercise: ({ button }) => button.click(),
    verify: async (_, { frame, button }) => {
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await expect(frame.getByRole('status')).toHaveText('Incidents: 7')
    },
  }))

test('a disabled client starts no request frames even with a preview board', ({ page }) =>
  mint({
    setup: async () => {
      const response = await page.goto('/api/boards/requests')
      if (!response?.ok()) throw Error('Expected preview board')
      const config = await response.json()
      await stubDashboard(page, config, 'requests', undefined, false)
      return { count: config.panels.length }
    },
    exercise: () => page.goto('/boards/requests'),
    verify: async (_, { count }) => {
      expect(count).toBeGreaterThan(0)
      await expect(page.getByText('⚠ Widget disabled')).toHaveCount(count)
      await expect(page.locator('iframe')).toHaveCount(0)
    },
  }))

test('a pause during module download reaches render before animation starts', ({ page }) =>
  mint({
    setup: async () => {
      const widget = await board(page, 'module')
      const download = Promise.withResolvers<void>()
      const release = Promise.withResolvers<void>()
      await page.route(`${origin}/motion.mjs`, async (route) => {
        download.resolve()
        await release.promise
        await route.fallback()
      })
      widget.policy.resolve()
      await download.promise
      await widget.toggle()
      return { widget, release }
    },
    exercise: ({ release }) => release.resolve(),
    verify: async (_, { widget }) => {
      widget.reply.resolve()
      await expect(widget.marker).toBeVisible()
      expect(await widget.still()).toBe(true)
      expect(await widget.position()).toBe('')
    },
  }))
