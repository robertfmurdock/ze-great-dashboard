import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempDisposable, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import {
  type APIRequestContext,
  test as base,
  expect,
  type Locator,
  type Page,
  type Request,
  type Route,
} from '@playwright/test'
import { parse } from 'yaml'
import { pack, version } from '../scripts/published/fixtures.mjs'
import { stubDashboard } from './client-support'
import { reuseDashboardModules } from './dashboard-modules'

const test = base.extend<object, { packagedWidgets: string }>({
  packagedWidgets: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright requires destructuring even with no fixture dependencies.
    async ({}, use) => {
      await using directory = await mkdtempDisposable(join(tmpdir(), 'oidc-widgets-'))
      const { client } = pack(directory.path, version)
      execFileSync('tar', ['-xzf', client, '-C', directory.path, 'package/widgets'])
      await use(join(directory.path, 'package/widgets'))
    },
    { scope: 'worker' },
  ],
})

const dashboardOrigin = new URL(process.env.PW_TEST_HTTP_ORIGIN ?? 'http://127.0.0.1')
const publicHost = new URL(process.env.PW_TEST_ORIGIN ?? 'http://public.dashboard.test').host
const assets = new URL(process.env.PW_TEST_ASSET_ORIGIN ?? 'http://127.0.0.1')
const localAssets = `http://127.0.0.1:${assets.port}/build`
// OIDC PKCE needs Web Crypto. Give the synthetic provider flow a secure browser origin.
const dashboard = 'https://dashboard.fixture.test'
const assetPath = `${dashboard}/__ASSET_PATH__`
const issuer = 'https://oidc.example.test'
const clientId = 'dashboard'
const board = 'operations'
const boardUrl = `${dashboard}/boards/${board}`
const bearers = ['fixture-access-token', 'fixture-replacement-token'] as const
const refreshToken = 'fixture-refresh-token'
const providerSession = {
  name: 'provider_session',
  value: 'active',
  url: issuer,
  sameSite: 'Lax',
  secure: true,
} as const

async function serveDashboard(page: Page, request: APIRequestContext, prerelease = false) {
  await reuseDashboardModules(page)
  await page.addInitScript(
    (env) => {
      window.env = {
        ...env,
        // The root callback serves the default board, as in a multi-board deployment.
        board: location.pathname.startsWith('/boards/') ? env.board : 'default',
      }
    },
    {
      assetPath,
      prerelease,
      assetPathId: 'sha256:644e4b913dada33b64ab521018c8541df48c4b93e2b0c14de80112c4e58a9f21',
      proxyPath: '/api',
      board,
      auth: { issuer, clientId, audience: 'dashboard-api' },
    },
  )
  await page.route(`${dashboard}/**`, async (route) => {
    const { pathname } = new URL(route.request().url())
    const asset = pathname.startsWith('/__ASSET_PATH__/')
    const response = asset
      ? await request.get(`${localAssets}${pathname.slice('/__ASSET_PATH__'.length)}`)
      : await request.get(dashboardOrigin.href, { headers: { host: publicHost } })
    if (asset) {
      await route.fulfill({ response })
      return
    }
    const html = await response.text()
    await route.fulfill({
      response,
      body: html
        .replace(/<script>window\.env = .*?<\/script>/, '')
        .replaceAll(`${assets.origin}/build`, assetPath),
    })
  })
  await page.route('**/api/**', async (route) => {
    const authorization = await route.request().headerValue('authorization')
    const authorized = bearers.some((bearer) => authorization === `Bearer ${bearer}`)
    await route.fulfill({ status: authorized ? 200 : 401, json: { panels: [] } })
  })
}

async function serveProvider(page: Page, firstTokenExpiresIn = 3600) {
  let issuedTokens = 0
  const rejectedRefreshes: string[] = []
  const authorizationRequests: { topLevel: boolean; prompt: string | null }[] = []
  await page.route(`${issuer}/.well-known/openid-configuration`, (route) =>
    route.fulfill({
      json: {
        issuer,
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/token`,
        end_session_endpoint: `${issuer}/logout`,
      },
    }),
  )
  await page.route(`${issuer}/authorize?**`, async (route) => {
    const request = route.request()
    const params = new URL(request.url()).searchParams
    authorizationRequests.push({
      topLevel: request.frame() === page.mainFrame(),
      prompt: params.get('prompt'),
    })
    const callback = new URL(params.get('redirect_uri') ?? '')
    callback.searchParams.set('state', params.get('state') ?? '')
    if ((await request.headerValue('cookie'))?.includes('provider_session=active'))
      callback.searchParams.set('code', 'fixture-code')
    else {
      callback.searchParams.set('error', 'login_required')
      callback.searchParams.set('error_description', 'fixture-private-provider-detail')
    }
    await navigate(route, callback.href)
  })
  await page.route(`${issuer}/token`, (route) => {
    const grant = new URLSearchParams(route.request().postData() ?? '')
    if (grant.get('grant_type') === 'refresh_token') {
      rejectedRefreshes.push(grant.get('refresh_token') ?? '')
      return route.fulfill({ status: 400, json: { error: 'invalid_grant' } })
    }
    const first = issuedTokens++ === 0
    return route.fulfill({
      json: {
        access_token: first ? bearers[0] : bearers[1],
        token_type: 'Bearer',
        expires_in: first ? firstTokenExpiresIn : 3600,
        refresh_token: refreshToken,
        id_token: `eyJhbGciOiJSUzI1NiJ9.${Buffer.from(
          JSON.stringify({ sub: 'fixture-subject', iss: issuer, aud: clientId }),
        ).toString('base64url')}.fixture-signature`,
      },
    })
  })
  await page.route(`${issuer}/logout?**`, (route) => navigate(route, `${dashboard}/`))
  return { authorizationRequests, rejectedRefreshes }
}

// A new document navigation lets Playwright route the callback to the HTTPS dashboard fixture.
function navigate(route: Route, target: string) {
  return route.fulfill({
    contentType: 'text/html',
    body: `<script>location.replace(${JSON.stringify(target)})</script>`,
  })
}

async function boardResponse(page: Page, accessToken: string) {
  const request = await page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === `/api/boards/${board}` &&
      request.headers().authorization === `Bearer ${accessToken}`,
    { timeout: 15_000 },
  )
  return request.response()
}

test('restores the requested board on reload using a first-party provider session', ({
  page,
  request,
  context,
}) =>
  mint({
    setup: async () => {
      await serveDashboard(page, request)
      const { authorizationRequests } = await serveProvider(page)
      await context.addCookies([providerSession])
      const [initialResponse] = await Promise.all([
        boardResponse(page, bearers[0]),
        page.goto(boardUrl),
      ])
      return { authorizationRequests, initialResponse }
    },
    exercise: async () => {
      const [response] = await Promise.all([boardResponse(page, bearers[1]), page.reload()])
      return response
    },
    verify: async (response, { authorizationRequests, initialResponse }) => {
      expect(initialResponse?.ok()).toBe(true)
      expect(response?.ok()).toBe(true)
      await expect(page).toHaveURL(boardUrl)
      await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
      expect(authorizationRequests).toEqual([
        { topLevel: true, prompt: 'none' },
        { topLevel: true, prompt: 'none' },
      ])
    },
  }))

test('offers sign-in when the provider requires interaction', ({ page, request }) =>
  mint({
    setup: async () => {
      await serveDashboard(page, request)
      return serveProvider(page)
    },
    exercise: () => page.goto(boardUrl),
    verify: async (_, { authorizationRequests }) => {
      await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
      await expect(page).toHaveURL(boardUrl)
      expect(authorizationRequests).toEqual([{ topLevel: true, prompt: 'none' }])
    },
  }))

test('exports a sanitized diagnostic after failed session restoration', ({ page, request }) =>
  mint({
    setup: async () => {
      await serveDashboard(page, request)
      await serveProvider(page)
      await page.goto(boardUrl)
      await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor()
      await page.getByRole('button', { name: /Diagnostics/ }).click()
    },
    exercise: async () => {
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Download', exact: true }).click(),
      ])
      return text(await download.createReadStream())
    },
    verify: (diagnostic) => {
      expect(
        JSON.parse(diagnostic).events.filter(
          ({ kind }: { kind: string }) => kind === 'auth-session',
        ),
      ).toEqual([
        expect.objectContaining({ outcome: 'restoring', trigger: 'startup' }),
        expect.objectContaining({ outcome: 'failed', phase: 'callback', reason: 'login_required' }),
      ])
      expect(diagnostic).not.toContain('fixture-private-provider-detail')
    },
  }))

test('recovers an open board after its access token expires and refresh fails', ({
  page,
  request,
  context,
}) =>
  mint({
    setup: async () => {
      await serveDashboard(page, request)
      const provider = await serveProvider(page, 120)
      await context.addCookies([providerSession])
      await page.clock.install()
      const [initialResponse] = await Promise.all([
        boardResponse(page, bearers[0]),
        page.goto(boardUrl),
      ])
      return { ...provider, initialResponse }
    },
    exercise: async () => {
      const [response] = await Promise.all([
        boardResponse(page, bearers[1]),
        page.clock.fastForward(122_000),
      ])
      return response
    },
    verify: async (response, { authorizationRequests, rejectedRefreshes, initialResponse }) => {
      expect(initialResponse?.ok()).toBe(true)
      expect(response?.ok()).toBe(true)
      await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
      expect(rejectedRefreshes).toEqual([refreshToken])
      expect(authorizationRequests).toEqual([
        { topLevel: true, prompt: 'none' },
        { topLevel: true, prompt: 'none' },
      ])
    },
  }))

test('respects explicit sign-out even when the provider session survives', ({
  page,
  context,
  request,
}) =>
  mint({
    setup: async () => {
      await serveDashboard(page, request)
      const provider = await serveProvider(page)
      await context.addCookies([providerSession])
      const [initialResponse] = await Promise.all([
        boardResponse(page, bearers[0]),
        page.goto(boardUrl),
      ])
      return { ...provider, initialResponse }
    },
    exercise: () => page.getByRole('button', { name: 'Sign out' }).click(),
    verify: async (_, { authorizationRequests, initialResponse }) => {
      expect(initialResponse?.ok()).toBe(true)
      await expect(page).toHaveURL(`${dashboard}/`)
      await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
      expect(await context.cookies(issuer)).toContainEqual(
        expect.objectContaining({ name: providerSession.name, value: providerSession.value }),
      )
      expect(authorizationRequests).toEqual([{ topLevel: true, prompt: 'none' }])
    },
  }))

async function openDashboardModal(
  page: Page,
  request: APIRequestContext,
  name: 'Security' | 'Update activity',
) {
  const panels = Array.from({ length: 12 }, (_, index) => ({
    id: `build-${index}`,
    type: 'pipeline-status',
  }))
  if (name === 'Security') {
    await serveDashboard(page, request)
    await serveProvider(page)
    await page.context().addCookies([providerSession])
    await page.route(`**/api/boards/${board}`, (route) => route.fulfill({ json: { panels } }))
    await page.goto(boardUrl)
  } else {
    await stubDashboard(page, { panels })
    await page.route('**/api/panel/**', (route) => route.fulfill({ status: 503 }))
    await page.goto('/')
  }
  const trigger = page.getByRole('button', { name, exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog')
  await dialog.waitFor()
  return { trigger, dialog }
}

for (const name of ['Security', 'Update activity'] as const) {
  test(`${name} prevents background interaction while open`, ({ page, request }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: 390, height: 600 })
        await openDashboardModal(page, request, name)
        const background = page.getByRole('button', { name: 'Pause motion', includeHidden: true })
        const scrollBefore = await page.evaluate(() => scrollY)
        return { background, scrollBefore }
      },
      exercise: async ({ background }) => {
        const backgroundFocused = await background.evaluate((button) => {
          button.focus({ preventScroll: true })
          return document.activeElement === button
        })
        // The Chromium command resolves after the whole gesture, including when scrolling is blocked.
        const input = await page.context().newCDPSession(page)
        try {
          await input.send('Input.synthesizeScrollGesture', {
            x: 8,
            y: 8,
            yDistance: 460,
            speed: 4_000,
            gestureSourceType: 'mouse',
          })
        } finally {
          await input.detach()
        }
        return { backgroundFocused, scrollDuring: await page.evaluate(() => scrollY) }
      },
      verify: async (result, { scrollBefore }) => {
        expect(scrollBefore).toBeGreaterThan(0)
        expect(result).toEqual({ backgroundFocused: false, scrollDuring: scrollBefore })
        await expect(page.getByRole('button', { name: 'Close' })).toBeFocused()
      },
    }))

  test(`Escape closes ${name} and restores focus to its opener`, ({ page, request }) =>
    mint({
      setup: () => openDashboardModal(page, request, name),
      exercise: () => page.keyboard.press('Escape'),
      verify: async (_output, { trigger, dialog }) => {
        await expect(dialog).toBeHidden()
        await expect(trigger).toBeFocused()
      },
    }))
}

async function reportingWidget(
  page: Page,
  id: string,
  type: string,
  connect: string[],
  finish: string,
) {
  const origin = `https://${id}.example.test`
  const destination = connect[0] ?? origin
  const config = { product: `config-marker-${id}` }
  const link = `https://source.example.test/${id}`
  const error = { kind: 'unreachable', message: `error-marker-${id}` }
  const reading = {
    panelId: id,
    state: 'error',
    observedAt: new Date().toISOString(),
    link,
    error,
  }
  const body = `
    export async function render({ container, config, data, onData }) {
      async function show(reading) {
        if (!reading) { container.textContent = "Waiting for a reading"; return }
        await fetch("${destination}/receipt", {
          method: "POST", body: JSON.stringify({config, reading})
        })
        ${finish}
      }
      onData(show)
      await show(data)
    }`
  const statement = `${id} <img src="https://policy.example.test/probe">\n${'privacy '.repeat(300)}`
  const policyUrl = `https://policy.example.test/${id}.txt`
  await page.route(policyUrl, (r) =>
    r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: statement }),
  )
  const widget = {
    security_policy: {
      url: policyUrl,
      integrity: `sha256-${createHash('sha256').update(statement).digest('base64')}`,
    },
    url: `${origin}/module-marker.mjs`,
    integrity: `sha256-${createHash('sha256').update(body).digest('base64')}`,
    connect,
    config,
  }

  await page.route(widget.url, (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body,
    }),
  )
  await page.route(`${destination}/receipt`, (r) =>
    r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: 'ok' }),
  )
  await page.route(`**/api/panel/${board}/${id}`, (r) =>
    r.fulfill({ headers: { 'x-dashboard-reading': 'accepted' }, json: reading }),
  )

  return {
    statement,
    panel: { id, type, widget, readingBinding: 'accepted' },
    origin,
    reading,
    receipt: page.waitForRequest(`${destination}/receipt`),
  }
}

async function serveWidgetDashboard(page: Page, request: APIRequestContext) {
  await serveDashboard(page, request, true)
  await serveProvider(page)
  await page.context().addCookies([providerSession])
  await page.route(`${dashboard}/widget/v2?**`, async (route) => {
    const url = new URL(route.request().url())
    const response = await request.get(new URL(url.pathname + url.search, dashboardOrigin).href, {
      headers: { host: publicHost.replace('public.', 'preview.') },
    })
    await route.fulfill({ response })
  })
}

async function packagedRelease(widgets: string, example: 'contributors' | 'release') {
  const file = (name: string) => join(widgets, name)
  const config = parse(await readFile(file(`${example}.yaml`), 'utf8'))
  return {
    board: config.boards.releases ?? config.boards.builds,
    modulePath: file(`${example}.mjs`),
    policyPath: file(`${example}.txt`),
  }
}

test.describe('Security details for external widgets', () => {
  test('signed-in viewers can inspect request details with the keyboard', ({ page, request }) =>
    mint({
      setup: async () => {
        await serveWidgetDashboard(page, request)
        const response = await request.get(new URL('/api/boards/requests', dashboardOrigin).href, {
          headers: { host: publicHost.replace('public.', 'preview.') },
        })
        const [panel] = (await response.json()).panels
        await page.route(`**/api/boards/${board}`, (r) => r.fulfill({ json: { panels: [panel] } }))
        await page.route(`**/api/boards/${board}/security`, (r) =>
          r.fulfill({ json: { oidc: true, policy: { mode: 'authenticated' } } }),
        )
        await page.route('https://widgets.example.org/**', (r) => r.abort())
        await page.goto(boardUrl)
        return panel.request_widget
      },
      exercise: () => page.getByRole('button', { name: 'Details', exact: true }).press('Enter'),
      verify: async (_, binding) => {
        await expect(page.getByText(new URL(binding.endpoint).host, { exact: true })).toBeVisible()
        await expect(page.locator('code').filter({ hasText: binding.resource })).toBeVisible()
        await expect(page.getByText(/The widget interprets/)).toBeVisible()
      },
    }))
  test('the packaged head commit slot discloses its names-only grant without identities', ({
    page,
    request,
    packagedWidgets,
  }) =>
    mint({
      setup: async () => {
        const release = await packagedRelease(packagedWidgets, 'contributors')
        const panel = release.board.panels[0]
        panel.readingBinding = 'accepted'
        const grant = panel.contributors_widget
        await serveWidgetDashboard(page, request)
        const headers = { 'access-control-allow-origin': '*' }
        await page.route(grant.url, (r) => r.fulfill({ headers, path: release.modulePath }))
        await page.route(grant.security_policy.url, (r) =>
          r.fulfill({ headers, path: release.policyPath }),
        )
        await page.route(`**/api/boards/${board}`, (r) =>
          r.fulfill({ headers: { 'x-dashboard-details': '2' }, json: release.board }),
        )
        await page.route(`**/api/boards/${board}/security`, (r) =>
          r.fulfill({ json: { oidc: true, policy: { mode: 'authenticated' } } }),
        )
        const author = 'Alex Doe'
        await page.route(`**/api/panel/${board}/${panel.id}?contributors=names`, (r) =>
          r.fulfill({
            headers: { 'x-dashboard-reading': 'accepted' },
            json: {
              panelId: panel.id,
              state: 'ok',
              observedAt: new Date().toISOString(),
              link: null,
              signal: {
                type: 'pipeline-status',
                status: 'failed',
                rawStatus: 'failure',
                name: 'Build',
                contributors: { state: 'complete', author, coAuthors: [] },
              },
            },
          }),
        )
        await page.goto(boardUrl)
        await page
          .frameLocator('iframe[title^="Head commit"]')
          .getByRole('img', { name: `Author ${author}` })
          .waitFor()
        return { grant, author, statement: await readFile(release.policyPath, 'utf8') }
      },
      exercise: () => page.getByRole('button', { name: 'Security', exact: true }).click(),
      verify: async (_, { grant, author, statement }) => {
        const dialog = page.getByRole('dialog', { name: 'Security details' })
        const entry = dialog.getByRole('region', { name: /Head commit contributors/ })
        await expect(entry).toContainText('Reading access approved')
        await expect(entry).toContainText('only the head commit author and co-author names')
        await expect(entry.getByRole('list')).toHaveText(new URL(grant.url).origin)
        await expect(entry.getByRole('link', { name: /Live author policy/ })).toHaveAttribute(
          'href',
          grant.security_policy.url,
        )
        await expect(entry.locator('pre')).toHaveJSProperty('textContent', statement)
        await expect(dialog).not.toContainText(author)
      },
    }))

  test('the packaged release board renders its reading and discloses the pinned author statement', ({
    page,
    request,
    packagedWidgets,
  }) =>
    mint({
      setup: async () => {
        const release = await packagedRelease(packagedWidgets, 'release')
        const panel = release.board.panels[0]
        panel.readingBinding = 'accepted'
        await serveWidgetDashboard(page, request)
        const headers = { 'access-control-allow-origin': '*' }
        await page.route(panel.widget.url, (r) => r.fulfill({ headers, path: release.modulePath }))
        await page.route(panel.widget.security_policy.url, (r) =>
          r.fulfill({ headers, path: release.policyPath }),
        )
        await page.route(`**/api/boards/${board}`, (r) => r.fulfill({ json: release.board }))
        await page.route(`**/api/boards/${board}/security`, (r) =>
          r.fulfill({ json: { oidc: true, policy: { mode: 'authenticated' } } }),
        )
        const reading = {
          panelId: panel.id,
          state: 'ok',
          observedAt: new Date().toISOString(),
          link: panel.link,
          signal: { type: 'http-value', value: '5.9.2' },
        }
        await page.route(`**/api/panel/${board}/${panel.id}`, (r) =>
          r.fulfill({ headers: { 'x-dashboard-reading': 'accepted' }, json: reading }),
        )
        await page.goto(boardUrl)
        return { panel, reading, statement: await readFile(release.policyPath, 'utf8') }
      },
      exercise: () => page.getByRole('button', { name: 'Security', exact: true }).click(),
      verify: async (_, { panel, reading, statement }) => {
        const frame = page.frameLocator(`iframe[title="Widget for ${panel.label}"]`)
        await expect(
          frame.getByRole('heading', { name: panel.widget.config.product }),
        ).toBeVisible()
        await expect(frame.getByText(reading.signal.value, { exact: true })).toBeVisible()
        await expect(page.getByText('✓ Value read')).toBeVisible()
        const entry = page.getByRole('region', { name: `${panel.label} · Whole panel` })
        await expect(entry.getByRole('link', { name: /Live author policy/ })).toHaveAttribute(
          'href',
          panel.widget.security_policy.url,
        )
        await expect(entry.locator('pre')).toHaveJSProperty('textContent', statement)
      },
    }))

  test('matches whole-panel deliveries after a crash and keeps Security usable from laptop to wall', ({
    page,
    request,
    context,
  }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: 1280, height: 720 })
        await serveWidgetDashboard(page, request)
        const deliveries = [
          await reportingWidget(
            page,
            'release',
            'http-value',
            [],
            'container.textContent = "Delivered"',
          ),
          await reportingWidget(
            page,
            'build',
            'pipeline-status',
            ['https://metrics.example.test'],
            'throw Error()',
          ),
        ]
        await context.addCookies([
          {
            url: 'https://policy.example.test',
            name: 'author',
            value: 'marker',
            sameSite: 'None',
            secure: true,
          },
        ])
        const policyRequests: Request[] = []
        page.on('request', (r) => {
          if (r.url().startsWith('https://policy.example.test/')) policyRequests.push(r)
        })
        const panels = deliveries.map(({ panel }) => panel)
        await page.route(`**/api/boards/${board}`, (r) => r.fulfill({ json: { panels } }))
        await page.route(`**/api/boards/${board}/security`, (r) =>
          r.fulfill({ json: { oidc: true, policy: { mode: 'authenticated' } } }),
        )
        await page.goto(boardUrl)
        await page.getByText(/Widget crashed/).waitFor()
        await Promise.all(deliveries.map(({ receipt }) => receipt))
        for (const { panel } of deliveries)
          await page.route(panel.widget.security_policy.url, (r) =>
            r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: 'Changed' }),
          )
        return { deliveries, policyRequests }
      },
      exercise: async () => {
        await page.getByRole('button', { name: 'Security', exact: true }).press('Enter')
        const dialog = page.getByRole('dialog', { name: 'Security details' })
        await dialog.getByText('Any verified API access token').waitFor()
        const statements = await dialog.locator('pre').allTextContents()
        const laptop = await dialogFit(dialog)
        await page.setViewportSize({ width: 3840, height: 2160 })
        return { dialog, laptop, statements }
      },
      verify: async ({ dialog, laptop, statements }, { deliveries, policyRequests }) => {
        expect(laptop).toEqual({ width: 1280, fits: true, closeRatio: 1 })
        expect(statements.sort()).toEqual(deliveries.map(({ statement }) => statement).sort())
        await expect(dialog).toContainText('Any verified API access token')
        await expect(dialog.getByRole('region', { name: 'build · Whole panel' })).toContainText(
          'Widget crashed',
        )
        await expect(
          dialog.getByRole('region', { name: 'release · Whole panel' }),
        ).not.toContainText('Widget crashed')
        for (const { panel, origin, reading, receipt, statement } of deliveries) {
          expect((await receipt).postDataJSON()).toEqual({
            config: panel.widget.config,
            reading,
          })
          const entry = dialog.getByRole('region', { name: `${panel.id} · Whole panel` })
          await expect(entry.locator('pre')).toHaveJSProperty('textContent', statement)
          await expect(entry.getByRole('link', { name: /Live author policy/ })).toHaveAttribute(
            'href',
            panel.widget.security_policy.url,
          )
          await expect(entry).toContainText(`Code from ${origin}`)
          await expect(entry.getByRole('listitem')).toHaveText([origin, ...panel.widget.connect])
          await expect(entry).toContainText('public configuration')
          await expect(entry).toContainText('full reading')
          await expect(entry).toContainText('source links and error details')
        }
        await expect(dialog).not.toContainText(
          /config-marker|error-marker|module-marker|source.example.test/,
        )
        for (const policyRequest of policyRequests) {
          const headers = await policyRequest.allHeaders()
          expect(headers.cookie).toBeUndefined()
          expect(headers.authorization).toBeUndefined()
          expect(headers.referer).toBeUndefined()
        }
        expect(policyRequests.map((r) => r.url()).sort()).toEqual(
          deliveries.map((d) => d.panel.widget.security_policy.url).sort(),
        )
        const wall = await dialogFit(dialog)
        expect(wall).toEqual({ width: 3840, fits: true, closeRatio: 1 })
      },
    }))
})

async function dialogFit(dialog: Locator) {
  const closeRatio = await dialog.getByRole('button', { name: 'Close' }).evaluate(
    (button) =>
      new Promise<number>((resolve) => {
        const observer = new IntersectionObserver(([entry]) => {
          observer.disconnect()
          resolve(entry.intersectionRatio)
        })
        observer.observe(button)
      }),
  )
  return dialog.evaluate(
    (el, closeRatio) => ({
      width: window.innerWidth,
      fits: el.scrollWidth <= el.clientWidth,
      closeRatio,
    }),
    closeRatio,
  )
}
