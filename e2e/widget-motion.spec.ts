import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type FrameLocator, type Locator, type Page, test } from '@playwright/test'
import { reuseDashboardModules } from './dashboard-modules'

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

type Mode = 'page' | 'module'

async function board(page: Page, ...modes: Mode[]) {
  await reuseDashboardModules(page)
  await page.route('**/api/boards/requests', async (route) => {
    const { panels } = await (await route.fetch()).json()
    const widgets = modes.map((mode, index) => {
      const entry = mode === 'page' ? 'motion.html' : 'motion.mjs'
      const panel = panels[index]
      const binding = panel.request_widget
      const manifest = JSON.parse(binding.manifest)
      if (mode === 'page') {
        manifest.widget.mode = 'page'
        binding.pageApproved = true
      }
      manifest.widget.url = `${origin}/${entry}`
      manifest.widget.integrity = digest(readFileSync(`examples/widgets/${entry}`, 'utf8'))
      binding.manifest = JSON.stringify(manifest)
      binding.integrity = digest(binding.manifest)
      return panel
    })
    await route.fulfill({ json: { panels: widgets } })
  })
  const policy = Promise.withResolvers<void>()
  await page.route(`${origin}/incidents.txt`, async (route) => {
    await policy.promise
    await route.fulfill({ headers, path: 'examples/widgets/incidents.txt' })
  })
  await serveExamples(page)
  const widgets = await Promise.all(
    modes.map((mode, index) =>
      requestWidget(page, mode, index === 0 ? 'checkout' : 'orders', 4 + index),
    ),
  )
  await page.goto('/boards/requests')
  const toggle = () => page.getByRole('button', { name: 'Pause motion' }).click()
  return { widgets, toggle, policy }
}

async function requestWidget(page: Page, mode: Mode, id: string, count: number) {
  const reply = Promise.withResolvers<void>()
  const pending = Promise.withResolvers<void>()
  let calls = 0
  await page.route(`**/api/widget/requests/${id}`, async (route) => {
    calls++
    pending.resolve()
    await reply.promise
    await route.fulfill({ json: { state: 'received', result: { count } } })
  })
  const frame = page.frameLocator(`iframe[title="Widget for ${id}"]`)
  return {
    mode,
    count,
    frame,
    marker: frame.getByText('◆'),
    pending: pending.promise,
    reply,
    calls: () => calls,
  }
}

async function still(marker: Locator) {
  return marker.evaluate(async (el) => {
    const start = (el as HTMLElement).style.transform
    for (let i = 0; i < 4; i++) {
      await new Promise(requestAnimationFrame)
      if (start !== (el as HTMLElement).style.transform) return false
    }
    return true
  })
}

async function movingMarker(frame: FrameLocator) {
  const marker = frame.getByText('◆')
  await expect.poll(() => still(marker)).toBe(false)
  return marker
}

function twoFrames(marker: Locator) {
  return marker.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  })
}

function watchNextStep(marker: Locator) {
  return marker.evaluateHandle(async (el) => {
    // Pause arrives by message. Look for a stable position before recording the first change.
    const position = () => (el as HTMLElement).style.transform
    let stopped = position()
    for (let i = 0; i < 10; i++) {
      await new Promise(requestAnimationFrame)
      if (position() === stopped) break
      stopped = position()
    }
    const motion: { stopped: string; next?: string } = { stopped }
    const observer = new MutationObserver(() => {
      if (position() === stopped) return
      observer.disconnect()
      motion.next = position()
    })
    observer.observe(el, { attributes: true, attributeFilter: ['style'] })
    return motion
  })
}

for (const mode of ['page', 'module'] as const) {
  test.describe(`motion in a request ${mode}`, () => {
    test('pause during verification prevents even the first step', ({ page }) =>
      mint({
        setup: async () => {
          await page.setViewportSize({ width: 390, height: 844 })
          const {
            widgets: [widget],
            policy,
            toggle,
          } = await board(page, mode)
          await page.getByText('Loading widget', { exact: false }).waitFor()
          await toggle()
          return { policy, widget }
        },
        exercise: ({ policy }) => policy.resolve(),
        verify: async (_, { widget }) => {
          await expect(widget.marker).toBeVisible()
          expect(await still(widget.marker)).toBe(true)
          expect(await widget.marker.evaluate((el) => (el as HTMLElement).style.transform)).toBe('')
          await expect(widget.frame.getByRole('button')).toHaveCount(0)
          widget.reply.resolve()
          await expect(widget.frame.getByRole('status')).toHaveText('Incidents: 4')
        },
      }))
  })
}

test('page and module finish pending readings but resume only when host and OS allow motion', ({
  page,
}) =>
  mint({
    setup: async () => {
      await page.setViewportSize({ width: 1920, height: 1080 })
      const { widgets, policy, toggle } = await board(page, 'page', 'module')
      policy.resolve()
      await Promise.all(
        widgets.map(async ({ pending, frame }) => {
          await pending
          await movingMarker(frame)
        }),
      )
      return { widgets, toggle }
    },
    exercise: async ({ widgets, toggle }) => {
      await toggle()
      const readings = await Promise.all(
        widgets.map(async (widget) => {
          const { marker, reply, frame } = widget
          const watch = await watchNextStep(marker)
          reply.resolve()
          await frame.getByText('Loading…').waitFor({ state: 'hidden' })
          const reading = await frame.getByRole('status').textContent()
          return { watch, reading, widget }
        }),
      )
      const observeFrames = () => Promise.all(widgets.map(({ marker }) => twoFrames(marker)))
      for (const reducedMotion of ['reduce', 'no-preference', 'reduce'] as const) {
        await page.emulateMedia({ reducedMotion })
        await observeFrames()
      }
      await toggle()
      await observeFrames()
      const paused = await Promise.all(
        readings.map(async (reading) => ({
          ...reading,
          ...(await reading.watch.jsonValue()),
        })),
      )
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      return paused
    },
    verify: async (paused) => {
      for (const { stopped, next, watch, reading, widget } of paused) {
        const { mode, count, calls, frame } = widget
        await expect(frame.getByRole('button'), mode).toHaveCount(0)
        expect(reading, mode).toBe(`Incidents: ${count}`)
        expect(next, `${mode} moved while paused`).toBeUndefined()
        const previous = Number(stopped.match(/\d+/)?.[0])
        await expect
          .poll(() => watch.evaluate((motion) => motion.next), {
            message: `${mode} first resumed step`,
          })
          .toBe(`translateX(${(previous + 1) % 100}px)`)
        expect(calls(), mode).toBe(1)
      }
    },
  }))

test('a resource-only host lets the page stop its own moving marker and receive the reading', ({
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
      return {
        frame,
        marker: await movingMarker(frame),
        button: frame.getByRole('button', { name: 'Pause motion' }),
      }
    },
    exercise: ({ button }) => button.click(),
    verify: async (_, { frame, button, marker }) => {
      expect(await still(marker)).toBe(true)
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await expect(frame.getByRole('status')).toHaveText('Incidents: 7')
    },
  }))

test('a pause during module download reaches render before animation starts', ({ page }) =>
  mint({
    setup: async () => {
      const {
        widgets: [widget],
        policy,
        toggle,
      } = await board(page, 'module')
      const download = Promise.withResolvers<void>()
      const release = Promise.withResolvers<void>()
      await page.route(`${origin}/motion.mjs`, async (route) => {
        download.resolve()
        await release.promise
        await route.fallback()
      })
      policy.resolve()
      await download.promise
      await toggle()
      return { widget, release }
    },
    exercise: ({ release }) => release.resolve(),
    verify: async (_, { widget }) => {
      widget.reply.resolve()
      await expect(widget.marker).toBeVisible()
      expect(await still(widget.marker)).toBe(true)
      expect(await widget.marker.evaluate((el) => (el as HTMLElement).style.transform)).toBe('')
    },
  }))
