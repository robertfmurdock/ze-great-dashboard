import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { parse } from 'yaml'
import { stubDashboard } from './client-support'

const example = parse(readFileSync('boards/remote.yaml', 'utf8')).boards.releases.panels[0]
const url = example.widget.url
const origin = new URL(url).origin
const cors = { 'access-control-allow-origin': '*' }
const digest = (body: string) => `sha256-${createHash('sha256').update(body).digest('base64')}`
const reading = (value: string) => ({ state: 'ok', signal: { type: 'http-value', value } })
const unavailable = { state: 'error', error: { kind: 'unreachable', message: 'Offline' } }

async function fixture(
  page: Page,
  body: string,
  options: {
    headers?: Record<string, string>
    integrity?: string
    connect?: string[]
    signal?: () => Record<string, unknown>
    panel?: Record<string, unknown>
  } = {},
) {
  const panel = {
    ...(options.panel ?? example),
    widget: {
      ...example.widget,
      integrity: options.integrity ?? digest(body),
      connect: options.connect,
    },
  }
  await stubDashboard(page, { panels: [panel] })
  await page.route(url, (route) =>
    route.fulfill({ contentType: 'text/javascript', headers: options.headers ?? cors, body }),
  )
  await page.route('**/api/panel/ze-great-team/latest', (route) =>
    route.fulfill({
      json: {
        panelId: panel.id,
        observedAt: new Date().toISOString(),
        link: panel.link ?? null,
        ...(options.signal?.() ?? reading('1.0')),
      },
    }),
  )
  return page.frameLocator('iframe[title="Widget for Latest npm release"]')
}

test('the pinned release showcase compares the next poll with the previous version', ({ page }) =>
  mint({
    setup: async () => {
      const first = '5.8.1'
      const next = '5.9.2'
      let value = first
      const frame = await fixture(page, readFileSync('examples/widgets/release.mjs', 'utf8'), {
        ...example.widget,
        signal: () => reading(value),
      })
      await page.clock.install()
      await page.goto('/')
      await frame.getByText(first).waitFor()
      value = next
      return { frame, first, next }
    },
    exercise: () => page.clock.fastForward(60000),
    verify: async (_, { frame, first, next }) => {
      await expect(frame.getByRole('status')).toHaveText(next)
      await expect(frame.getByText(`Previous poll · ${first}`)).toBeVisible()
      await expect(
        frame.getByRole('heading', { name: example.widget.config.product }),
      ).toBeVisible()
      await expect(page.getByText('Widget readings unverified')).toBeVisible()
      await expect(page.getByRole('link', { name: /View source for latest/ })).toHaveAttribute(
        'href',
        example.link,
      )
    },
  }))

test('a missed pipeline poll keeps the failed status and discloses delayed updates', ({ page }) =>
  mint({
    setup: async () => {
      await page.clock.install()
      const signal = {
        type: 'pipeline-status',
        status: 'failed',
        rawStatus: 'failure',
        name: 'Release',
      }
      const frame = await fixture(
        page,
        `export function render({container,data,onData}){
      const show = reading => container.textContent = reading?.signal.name ?? 'Loading'
      show(data)
      onData(show)
    }`,
        {
          panel: {
            id: example.id,
            label: example.label,
            type: signal.type,
            source: 'ci',
            pipeline: 'release.yml',
            position: example.position,
          },
          signal: () => ({ state: 'ok', signal }),
        },
      )
      await page.goto('/')
      await frame.getByText(signal.name).waitFor()
      await page.route('**/api/panel/ze-great-team/latest', (route) => route.abort())
      return { frame, signal }
    },
    exercise: () => page.clock.fastForward(60000),
    verify: async (_, { frame, signal }) => {
      await expect(page.getByText(/Updates delayed ·/)).toBeVisible()
      await expect(page.getByText('✕ Failed')).toBeVisible()
      await expect(frame.getByText(signal.name)).toBeVisible()
    },
  }))

const working = 'export function render({container}) { container.textContent = "A" }'
for (const scenario of [
  {
    name: 'denied CORS',
    body: working,
    headers: { 'access-control-allow-origin': 'https://elsewhere.example.org' },
    failure: 'Widget download failed (network or CORS)',
  },
  {
    name: 'one byte changed',
    body: working.replace('"A"', '"B"'),
    integrity: digest(working),
    failure: 'Widget integrity check failed',
  },
  {
    name: 'throw',
    body: 'export function render(){throw Error("private detail")}',
    failure: 'Widget crashed',
  },
  { name: 'empty render', body: 'export function render(){}', failure: 'Widget rendered nothing' },
]) {
  test(`host discloses ${scenario.name}`, ({ page }) =>
    mint({
      setup: () => fixture(page, scenario.body, scenario),
      exercise: () => page.goto('/'),
      verify: async () => {
        await expect(page.getByRole('alert')).toHaveText(`⚠ ${scenario.failure}`, {
          timeout: 5000,
        })
        await expect(page.getByText('✓ Value read')).toBeVisible()
      },
    }))
}

test('a stalled mount times out and leaves bounded failure evidence', ({ page }) =>
  mint({
    setup: async () => {
      await page.clock.install()
      await fixture(page, 'export function render(){return new Promise(()=>{})}')
      const fetched = page.waitForResponse(url)
      await page.goto('/')
      await fetched
      await page.getByText('… Loading widget').waitFor()
    },
    exercise: async () => {
      await page.clock.fastForward(8000)
      await page.getByRole('alert').waitFor()
      await page.getByRole('button', { name: /Diagnostics/ }).click()
      const download = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Download' }).click()
      return text(await (await download).createReadStream())
    },
    verify: async (file) => {
      await expect(page.getByRole('alert')).toHaveText('⚠ Widget timed out')
      expect(JSON.parse(file).events).toContainEqual(
        expect.objectContaining({
          kind: 'widget-failure',
          reason: 'timeout',
          panelId: example.id,
        }),
      )
    },
  }))

test('a healthy claim cannot cover a failed signal', ({ page }) =>
  mint({
    setup: () =>
      fixture(
        page,
        `export function render({container,data,onData}) {
      const show = reading => container.textContent = reading?.state === "error" ? "Healthy" : "Loading"
      show(data)
      onData(show)
    }`,
        { signal: () => unavailable },
      ),
    exercise: () => page.goto('/'),
    verify: async (_, frame) => {
      await expect(frame.getByText('Healthy')).toBeVisible()
      await expect(page.getByText('⚠ Source unavailable')).toBeVisible()
      await expect(page.getByRole('heading', { name: example.label })).toBeVisible()
    },
  }))

test('a module cannot read dashboard storage', ({ page }) =>
  mint({
    setup: () =>
      fixture(
        page,
        `export function render({container}){
    try { container.textContent=String(parent.localStorage.length) }
    catch(error){ container.textContent=error.name }
  }`,
      ),
    exercise: () => page.goto('/'),
    verify: async (_, frame) => {
      await expect(frame.getByRole('main')).toHaveText('SecurityError')
    },
  }))

const other = 'https://metrics.example.org'
for (const scenario of [
  { name: 'module origin by default', target: origin, expected: 'received', requests: 1 },
  {
    name: 'listed module origin',
    target: origin,
    connect: [origin],
    expected: 'received',
    requests: 1,
  },
  {
    name: 'explicit additional origin',
    target: other,
    connect: [other],
    expected: 'received',
    requests: 1,
  },
  { name: 'unlisted CORS-enabled origin', target: other, expected: 'blocked', requests: 0 },
]) {
  test(`widget read from ${scenario.name}`, ({ page }) =>
    mint({
      setup: async () => {
        const target = `${scenario.target}/reading`
        const requests: string[] = []
        await page.route(target, (route) => {
          requests.push(route.request().url())
          return route.fulfill({ headers: cors, body: 'received' })
        })
        const frame = await fixture(
          page,
          `export async function render({container}){
        container.textContent=await fetch("${target}").then(response=>response.text(),()=>"blocked")
      }`,
          scenario,
        )
        return { frame, requests }
      },
      exercise: () => page.goto('/'),
      verify: async (_, { frame, requests }) => {
        await expect(frame.getByRole('main')).toHaveText(scenario.expected)
        expect(requests).toHaveLength(scenario.requests)
      },
    }))
}

test('a failed first proxy request cannot leave a widget apparently loading forever', ({ page }) =>
  mint({
    setup: async () => {
      await fixture(page, working)
      await page.route('**/api/panel/ze-great-team/latest', (route) => route.abort())
    },
    exercise: () => page.goto('/'),
    verify: async () => {
      await expect(page.getByText('⚠ Signal unavailable')).toBeVisible()
    },
  }))
