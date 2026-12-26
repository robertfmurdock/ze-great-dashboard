import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { publicFailureEvidence, runningFieldGeometry, stubDashboard } from './client-support'

test.use(publicFailureEvidence)

const signalFieldBoard = {
  panels: [
    {
      id: 'live-build',
      type: 'pipeline-status',
      running_animation: 'telemetry-bloom',
      position: { x: 0, y: 0, w: 6, h: 12 },
    },
    {
      id: 'fast-build',
      type: 'pipeline-status',
      running_animation: 'release-transit',
      position: { x: 6, y: 0, w: 6, h: 12 },
    },
    {
      id: 'legacy-signal-build',
      type: 'pipeline-status',
      running_animation: 'signal-field',
      position: { x: 0, y: 12, w: 12, h: 12 },
    },
    {
      id: 'falling-shapes-build',
      type: 'pipeline-status',
      running_animation: 'falling-shapes',
      position: { x: 0, y: 24, w: 12, h: 2 },
    },
    {
      id: 'narrow-bloom-build',
      type: 'pipeline-status',
      running_animation: 'telemetry-bloom',
      position: { x: 0, y: 26, w: 2, h: 2 },
    },
    {
      id: 'snowman-build',
      type: 'pipeline-status',
      running_animation: 'snowman',
      position: { x: 2, y: 26, w: 2, h: 2 },
    },
    {
      id: 'weather-medium-build',
      type: 'pipeline-status',
      running_animation: 'status-weather',
      position: { x: 4, y: 26, w: 2, h: 5 },
    },
    {
      id: 'weather-narrow-build',
      type: 'pipeline-status',
      running_animation: 'status-weather',
      position: { x: 6, y: 26, w: 1, h: 5 },
    },
    {
      id: 'flight-build',
      type: 'pipeline-status',
      running_animation: 'flight-path',
      position: { x: 7, y: 26, w: 2, h: 5 },
    },
    {
      id: 'flight-normal-build',
      type: 'pipeline-status',
      running_animation: 'flight-path',
      position: { x: 9, y: 26, w: 2, h: 5 },
    },
  ],
}

/** A live pipeline response with deliberate normal or overdue timing. */
function runningPipelineEnvelope(
  panelId: string,
  {
    elapsedMs = 0,
    estimatedDurationMs = 300_000,
  }: { elapsedMs?: number; estimatedDurationMs?: number } = {},
) {
  const now = Date.now()
  return {
    panelId,
    state: 'ok' as const,
    observedAt: new Date(now).toISOString(),
    link: null,
    signal: {
      type: 'pipeline-status' as const,
      status: 'running' as const,
      rawStatus: 'in_progress',
      name: 'Build',
      runStartedAt: new Date(now - elapsedMs).toISOString(),
      estimatedDurationMs,
    },
  }
}

async function stubRunningFields(page: Page) {
  const runningSignal = runningPipelineEnvelope('live-build')
  await stubDashboard(page, signalFieldBoard)
  await page.route('**/api/panel/**', (route) => {
    const panelId = decodeURIComponent(
      new URL(route.request().url()).pathname.split('/').at(-1) ?? '',
    )
    const envelope =
      panelId === 'flight-build'
        ? runningPipelineEnvelope(panelId, { elapsedMs: 360_000 })
        : { ...runningSignal, panelId }
    return route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(envelope),
    })
  })

  await page.setViewportSize({ width: 1440, height: 900 })
}

test('pauses running animation while keeping pipeline status readable', ({ page }) =>
  mint({
    setup: async () => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await stubRunningFields(page)
      await page.goto('/')
      const panel = page.locator('#panel-fast-build')
      const packet = panel.locator('[data-running-part="transit-packet"]').first()
      const before = await packet.evaluate((element) => element.getAnimations()[0]?.playState)
      return { before, packet, panel }
    },
    exercise: () => page.getByRole('button', { name: 'Pause motion' }).click({ timeout: 2_000 }),
    verify: async (_output, { before, packet, panel }) => {
      expect(before).toBe('running')
      await expect
        .poll(() => packet.evaluate((element) => element.getAnimations()[0]?.playState))
        .toBe('paused')
      await expect(panel).toContainText('Running')
    },
  }))

test('renders panel-scale running fields behind readable content', ({ page }) =>
  mint({
    setup: async () => {
      await stubRunningFields(page)
    },
    exercise: async () => {
      await page.goto('/')
    },
    verify: async () => {
      const field = page.locator('[data-running-field][data-animation="telemetry-bloom"]').first()
      await expect(field).toBeVisible()
      const large = await runningFieldGeometry(field)
      const packetAnimation = await field
        .locator('[data-running-part="bloom-marker"]')
        .first()
        .evaluate((element) => getComputedStyle(element).animationName)
      await expect(page.locator('#panel-live-build [data-panel-status]')).toBeInViewport({
        ratio: 1,
      })
      expect(large.field.left).toBeGreaterThanOrEqual(large.panel.left)
      expect(large.field.bottom).toBeLessThanOrEqual(large.panel.bottom)
      await expectStatusInFrontOf(field)
      expect(packetAnimation).not.toBe('none')

      // The compact decision must follow the panel's rendered width, not the viewport width.
      const narrowBloom = page
        .locator('[data-running-field][data-animation="telemetry-bloom"]')
        .nth(1)
      await expect(narrowBloom).toBeVisible()
      expect(
        await narrowBloom
          .locator('[data-running-part="bloom-lanes"]')
          .evaluate((element) => getComputedStyle(element).display),
      ).toBe('none')

      const transit = page.locator('[data-running-field][data-animation="release-transit"]')
      await expect(transit).toBeVisible()
      expect(
        await transit
          .locator('[data-running-part="transit-packet"]')
          .evaluate((element) => getComputedStyle(element).animationName),
      ).not.toBe('none')

      const falling = page.locator('[data-running-field][data-animation="falling-shapes"]')
      await expect(falling).toBeVisible()
      const fallingField = falling.locator('[data-running-part="falling-shapes-field"]')
      await expect(fallingField).toHaveAttribute('data-direction', 'horizontal')

      const snowman = page.locator('[data-running-field][data-animation="snowman"]')
      await expect(snowman).toBeVisible()
      const snowmanBounds = await runningFieldGeometry(snowman)
      expect(snowmanBounds.field.right).toBeLessThanOrEqual(snowmanBounds.panel.right)
      expect(snowmanBounds.field.bottom).toBeLessThanOrEqual(snowmanBounds.panel.bottom)
      await expect(snowman.locator('[data-running-part="snowman-canvas"]')).toBeVisible()

      const weather = page.locator('[data-running-field][data-animation="status-weather"]')
      await expect(weather).toHaveCount(2)
      const [mediumWeather, narrowWeather] = await Promise.all([
        runningFieldGeometry(weather.nth(0)),
        runningFieldGeometry(weather.nth(1)),
      ])
      const textures = await weather.evaluateAll((fields) =>
        fields.map((field) => {
          const haze = field.querySelector('[data-running-part="weather-haze"]')
          return {
            haze: Boolean(haze?.getClientRects().length),
            otherMotion: field
              .getAnimations({ subtree: true })
              .some(
                (animation) =>
                  animation.effect instanceof KeyframeEffect && animation.effect.target !== haze,
              ),
          }
        }),
      )
      expect(textures).toEqual([
        { haze: true, otherMotion: true },
        { haze: true, otherMotion: false },
      ])
      expect(mediumWeather.panel.width).toBeGreaterThan(10 * 16)
      expect(mediumWeather.panel.width).toBeLessThan(40 * 16)
      expect(mediumWeather.panel.height).toBeGreaterThan(6 * 16)
      expect(mediumWeather.field.left).toBeGreaterThanOrEqual(mediumWeather.panel.left)
      expect(mediumWeather.field.right).toBeLessThanOrEqual(mediumWeather.panel.right)
      await expectStatusInFrontOf(weather.nth(0))
      expect(narrowWeather.panel.width).toBeLessThan(10 * 16)
      expect(narrowWeather.panel.height).toBeGreaterThan(6 * 16)

      const flight = page.locator(
        '[data-running-field][data-animation="flight-path"][data-overdue="true"]',
      )
      await expect(flight).toBeVisible()
      await expect(flight.locator('[data-running-part="flight-path"]')).toHaveAttribute(
        'data-flight-stage',
        'approach',
      )
      await expect(flight).toHaveAttribute('data-overdue', 'true')
      await expect(flight.locator('[data-running-part="flight-plane"]')).toBeVisible()
      const flightFraming = await flight.evaluate((element) => {
        const plane = element.querySelector<HTMLElement>('[data-running-part="flight-plane"]')
        const runway = element.querySelector<HTMLElement>(
          '[data-running-part="flight-ground-runway"]',
        )
        const field = element.getBoundingClientRect()
        const planeBounds = plane?.getBoundingClientRect()
        const runwayBounds = runway?.getBoundingClientRect()
        return {
          planeCenterX: planeBounds ? (planeBounds.left + planeBounds.right) / 2 - field.left : 0,
          planeCenterY: planeBounds ? (planeBounds.top + planeBounds.bottom) / 2 - field.top : 0,
          width: field.width,
          height: field.height,
          runwayBelowPlane: planeBounds && runwayBounds ? runwayBounds.top - planeBounds.bottom : 0,
        }
      })
      // The bounding box includes the swept wing and slight approach pitch, so use a visual center band.
      expect(Math.abs(flightFraming.planeCenterX - flightFraming.width / 2)).toBeLessThan(
        flightFraming.width * 0.05,
      )
      expect(Math.abs(flightFraming.planeCenterY - flightFraming.height / 2)).toBeLessThan(
        flightFraming.height * 0.08,
      )
      expect(flightFraming.runwayBelowPlane).toBeGreaterThan(8)
      expect(
        await flight
          .locator('[data-running-part="flight-plane"]')
          .evaluate((element) => getComputedStyle(element).animationName),
      ).not.toBe('none')

      const normalFlight = page.locator(
        '[data-running-field][data-animation="flight-path"]:not([data-overdue])',
      )
      await expect(normalFlight).toBeVisible()
      const [normalVelocity, overdueVelocity] = await Promise.all(
        [normalFlight, flight].map(async (field) =>
          field.locator('[data-running-part="flight-ground"]').evaluate((element) => {
            const terrain = element.querySelector<HTMLElement>(
              '[data-running-part="flight-ground-terrain"]',
            )
            const overdrive = element.querySelector<HTMLElement>(
              '[data-running-part="flight-ground-overdrive"]',
            )
            return {
              terrainAnimation: terrain ? getComputedStyle(terrain).animationName : 'none',
              terrainDuration: terrain
                ? Number.parseFloat(getComputedStyle(terrain).animationDuration)
                : 0,
              overdriveAnimation: overdrive ? getComputedStyle(overdrive).animationName : 'none',
              overdriveDuration: overdrive
                ? Number.parseFloat(getComputedStyle(overdrive).animationDuration)
                : 0,
              overdriveOpacity: overdrive
                ? Number.parseFloat(getComputedStyle(overdrive).opacity)
                : 0,
            }
          }),
        ),
      )
      expect(normalVelocity.terrainAnimation).not.toBe('none')
      expect(overdueVelocity.terrainDuration).toBe(normalVelocity.terrainDuration)
      expect(overdueVelocity.overdriveAnimation).not.toBe('none')
      expect(overdueVelocity.overdriveDuration).toBeLessThan(overdueVelocity.terrainDuration)
      expect(overdueVelocity.overdriveOpacity).toBeGreaterThan(normalVelocity.overdriveOpacity)
      const groundTravel = await flight
        .locator('[data-running-part="flight-ground-terrain"]')
        .evaluate(async (element) => {
          const before = element.getBoundingClientRect().left
          await new Promise<void>((resolve) => {
            let frames = 12
            const nextFrame = () => {
              frames -= 1
              if (frames === 0) resolve()
              else requestAnimationFrame(nextFrame)
            }
            requestAnimationFrame(nextFrame)
          })
          return Math.abs(element.getBoundingClientRect().left - before)
        })
      expect(groundTravel).toBeGreaterThan(0)

      const legacySignal = page.locator('[data-running-progress="signal-field"]')
      await expect(legacySignal).toBeVisible()
      const legacySignalLayout = await legacySignal.evaluate((element) => {
        const visual = element.querySelector<HTMLElement>('[data-running-visual]')
        const tracks = element.querySelector<HTMLElement>('[data-running-part="signal-tracks"]')
        return {
          visualHeight: visual?.getBoundingClientRect().height ?? 0,
          tracksDisplay: tracks ? getComputedStyle(tracks).display : 'none',
        }
      })
      // Activity inspection is an on-demand overlay, so the primary grid keeps its full footprint.
      expect(legacySignalLayout.visualHeight).toBeGreaterThan(70)
      expect(legacySignalLayout.tracksDisplay).toBe('flex')
    },
  }))

async function expectStatusInFrontOf(field: Locator) {
  const { panel, layers } = await field.evaluate((element) => {
    const panel = element.closest<HTMLElement>('[data-panel]')
    const status = panel?.querySelector('[data-panel-status]')
    if (!panel || !status) throw new Error('Expected a pipeline status beside the running field')
    const { x, y, width, height } = status.getBoundingClientRect()
    // Decorative fields normally opt out of hit testing. Include both boxes without changing their stacking.
    const previous = element.style.pointerEvents
    try {
      element.style.pointerEvents = 'auto'
      const layers = document
        .elementsFromPoint(x + width / 2, y + height / 2)
        .filter((hit) => hit === status || hit === element)
        .map((hit) => (hit === status ? 'status' : 'field'))
      return { panel: panel.id, layers }
    } finally {
      element.style.pointerEvents = previous
    }
  })
  expect(layers, `${panel} layers at the status center, front to back`).toEqual(['status', 'field'])
}

test('adapts a running board to resizing and reduced motion', ({ page }) =>
  mint({
    setup: async () => {
      await stubRunningFields(page)
      await page.goto('/')
      await page.locator('[data-running-field][data-animation="telemetry-bloom"]').first().waitFor()
      await page
        .locator('[data-running-field][data-animation="flight-path"][data-overdue="true"]')
        .waitFor()
    },
    exercise: async () => {
      const field = page.locator('[data-running-field][data-animation="telemetry-bloom"]').first()
      const wideViewport = page.viewportSize()
      if (!wideViewport) throw new Error('Expected a configured viewport')
      const measure = () =>
        field.evaluate((element) => {
          const lanes = element.querySelector<HTMLElement>('[data-running-part="bloom-lanes"]')
          return {
            lanesVisible: lanes ? getComputedStyle(lanes).display !== 'none' : false,
            documentWidth: document.documentElement.scrollWidth,
            viewportWidth: window.innerWidth,
          }
        })
      const wide = await measure()
      const narrow = await test.step('Resize the running board', async () => {
        await page.setViewportSize({ width: 390, height: 844 })
        return measure()
      })
      await test.step('Restore the wide viewport and enable reduced motion', async () => {
        await page.setViewportSize(wideViewport)
        await page.emulateMedia({ reducedMotion: 'reduce' })
      })
      return { wide, narrow }
    },
    verify: async ({ wide, narrow }) => {
      expect(wide.lanesVisible).toBe(true)
      expect(narrow.lanesVisible).toBe(false)
      expect(narrow.documentWidth).toBeLessThanOrEqual(narrow.viewportWidth)
      const field = page.locator('[data-running-field][data-animation="telemetry-bloom"]').first()
      const snowman = page.locator('[data-running-field][data-animation="snowman"]')
      const legacySignal = page.locator('[data-running-progress="signal-field"]')
      const flight = page.locator(
        '[data-running-field][data-animation="flight-path"][data-overdue="true"]',
      )
      await expect(snowman.locator('[data-running-part="snowman-field"]')).toHaveAttribute(
        'data-reduced-motion',
        'true',
      )
      await expect(snowman.locator('[data-running-part="snowman-canvas"]')).toBeVisible()
      expect(
        await field
          .locator('[data-running-part="bloom-marker"]')
          .first()
          .evaluate((element) => getComputedStyle(element).animationName),
      ).toBe('none')
      expect(
        await legacySignal
          .locator('[data-running-part="signal-marker"]')
          .first()
          .evaluate((element) => getComputedStyle(element).animationName),
      ).toBe('none')
      expect(
        await flight
          .locator('[data-running-part="flight-plane"]')
          .evaluate((element) => getComputedStyle(element).animationName),
      ).toBe('none')
      await expect(page.locator('[data-panel-content]').first()).toContainText('Elapsed')
    },
  }))

test('Bloom catches up with elapsed time after a wall clock change between polls', ({ page }) =>
  mint({
    setup: async () => {
      const run = runningPipelineEnvelope('bloom', {
        elapsedMs: 126_000,
        estimatedDurationMs: 600_000,
      })
      await stubDashboard(page, {
        panels: [
          {
            id: 'bloom',
            refresh: '5m',
            running_refresh: '5m',
            type: 'pipeline-status',
            running_animation: 'telemetry-bloom',
            position: { x: 0, y: 0, w: 12, h: 6 },
          },
        ],
      })
      await page.route('**/api/panel/**', (route) => route.fulfill({ json: run }))
      await page.clock.install({ time: new Date(run.observedAt) })
      await page.goto('/')
      const panel = page.locator('#panel-bloom')
      const progress = () =>
        panel.locator('[data-running-field]').evaluate((field) => {
          function bounds(part: string) {
            const element = field.querySelector(`[data-running-part="${part}"]`)
            if (!element) throw new Error(`Missing ${part}`)
            return element.getBoundingClientRect()
          }
          const lane = bounds('bloom-lane')
          return {
            frontier: bounds('frontier').width / field.getBoundingClientRect().width,
            marker: (bounds('bloom-marker-anchor').left - lane.left) / lane.width,
          }
        })
      await expect.poll(progress).toMatchObject({ frontier: expect.closeTo(0.21, 2) })
      return { panel, progress }
    },
    exercise: () => page.clock.fastForward(60_000),
    verify: async (_, { panel, progress }) => {
      await expect(panel).toContainText('Elapsed 3m ')
      await expect.poll(progress).toMatchObject({ frontier: expect.closeTo(0.31, 2) })
      const { marker, frontier } = await progress()
      expect(marker).toBeCloseTo(frontier, 3)
    },
  }))

test('signal and bloom markers reverse without restarting as progress advances', ({ page }) =>
  mint({
    setup: async () => {
      const motionBoard = {
        panels: [
          {
            id: 'bloom-build',
            type: 'pipeline-status',
            running_animation: 'telemetry-bloom',
            position: { x: 0, y: 0, w: 12, h: 6 },
          },
          {
            id: 'signal-build',
            type: 'pipeline-status',
            running_animation: 'signal-field',
            position: { x: 0, y: 6, w: 12, h: 6 },
          },
        ],
      }
      const runningSignal = runningPipelineEnvelope('motion-build', { elapsedMs: 120_000 })
      await stubDashboard(page, motionBoard)
      await page.route('**/api/panel/**', (route) => {
        const panelId = decodeURIComponent(
          new URL(route.request().url()).pathname.split('/').at(-1) ?? '',
        )
        return route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ ...runningSignal, panelId }),
        })
      })

      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/')
      await page.waitForFunction(() =>
        ['bloom', 'signal'].every(
          (name) =>
            document.querySelector(`[data-running-part="${name}-marker"]`)?.getAnimations()[0]
              ?.startTime != null,
        ),
      )
    },
    exercise: () =>
      page.evaluate(async () => {
        async function follow(name: string) {
          const markers = document.querySelectorAll<HTMLElement>(
            `[data-running-part="${name}-marker"]`,
          )
          // Follow an already phased lane with room to see both sides of its next turn.
          const body =
            [...markers].findLast((marker) => {
              const animation = marker.getAnimations()[0]
              const timing = animation?.effect?.getComputedTiming()
              if (!timing || animation.startTime == null) return false
              const phase =
                ((Number(animation.currentTime) - timing.delay) / Number(timing.duration)) % 1
              return phase >= 0.45 && phase <= 0.8
            }) ?? markers[0]
          const anchor = body?.closest(`[data-running-part="${name}-marker-anchor"]`)
          const field = body?.closest('[data-running-field], [data-running-progress]')
          const animation = body?.getAnimations()[0]
          if (!body || !anchor || !field || !animation?.effect)
            throw Error(`Missing ${name} animation`)
          const timing = animation.effect.getComputedTiming()
          const duration = Number(timing.duration)
          const elapsed = Number(animation.currentTime) - timing.delay
          const turnAt = Number(document.timeline.currentTime) + duration - (elapsed % duration)
          // Normalize both directions so the next turn is a maximum in either iteration.
          const direction = Math.floor(elapsed / duration) % 2 === 0 ? 1 : -1
          const samples = []
          for (;;) {
            const bounds = field.getBoundingClientRect()
            const marker = body.getBoundingClientRect()
            const x = anchor.getBoundingClientRect().left
            samples.push({
              offset: direction * (marker.left - x),
              anchor: x,
              inside: marker.left >= bounds.left && marker.right <= bounds.right,
              start:
                body.isConnected && body.getAnimations()[0] === animation
                  ? animation.startTime
                  : null,
            })
            // Observe the return stroke on a real frame, even if the turn itself was skipped.
            if (Number(document.timeline.currentTime) >= turnAt + duration / 5) break
            await new Promise(requestAnimationFrame)
          }
          return { name, duration, samples, alternation: timing.direction }
        }
        return Promise.all([follow('bloom'), follow('signal')])
      }),
    verify: (markers) => {
      for (const { name, duration, samples, alternation } of markers) {
        const first = samples[0]
        const last = samples.at(-1)
        if (!first || !last) throw Error(`Missing ${name} samples`)
        expect(first.start, name).not.toBeNull()
        expect(duration, name).toBe(3200)
        expect(alternation, name).toBe('alternate')
        expect(
          samples.every((sample) => sample.inside),
          name,
        ).toBe(true)
        expect(
          samples.every((sample) => sample.start === first.start),
          `${name} keeps the original animation start`,
        ).toBe(true)
        expect(last.anchor, name).toBeGreaterThan(first.anchor)
        const turn = Math.max(...samples.map((sample) => sample.offset))
        expect(turn - first.offset, `${name} moves into the turn`).toBeGreaterThan(1)
        expect(turn - last.offset, `${name} reverses`).toBeGreaterThan(1)
      }
    },
  }))

test('keeps the focused signal-field demo expanded at panel scale', ({ page }) =>
  mint({
    setup: async () => {
      const reviewBoard = {
        panels: [
          {
            id: 'signal-field-motion-review',
            type: 'pipeline-animation-demo',
            running_animation: 'signal-field',
            position: { x: 0, y: 0, w: 12, h: 12 },
          },
        ],
      }
      await stubDashboard(page, reviewBoard)
      await page.setViewportSize({ width: 1440, height: 900 })
      return { reviewBoard }
    },
    exercise: async () => {
      await page.goto('/')
      return page.locator('[data-running-progress="signal-field"]').evaluate((element) => {
        const panel = element.closest<HTMLElement>('[data-panel]')?.getBoundingClientRect()
        const visual = element
          .querySelector<HTMLElement>('[data-running-visual]')
          ?.getBoundingClientRect()
        const tracks = element.querySelector<HTMLElement>('[data-running-part="signal-tracks"]')
        return {
          panelWidth: panel?.width ?? 0,
          panelHeight: panel?.height ?? 0,
          visualWidth: visual?.width ?? 0,
          visualHeight: visual?.height ?? 0,
          tracksDisplay: tracks ? getComputedStyle(tracks).display : 'none',
        }
      })
    },
    verify: (geometry) => {
      expect(geometry.visualWidth).toBeGreaterThan(geometry.panelWidth * 0.8)
      expect(geometry.visualHeight).toBeGreaterThan(geometry.panelHeight * 0.5)
      expect(geometry.tracksDisplay).toBe('flex')
    },
  }))

test('keeps signal-field expanded through a medium-width wallboard card without reserving a timer column', ({
  page,
}) =>
  mint({
    setup: async () => {
      const reviewBoard = {
        panels: [
          {
            id: 'signal-field-medium-review',
            type: 'pipeline-animation-demo',
            running_animation: 'signal-field',
            position: { x: 0, y: 0, w: 3, h: 12 },
          },
        ],
      }
      await stubDashboard(page, reviewBoard)
      await page.setViewportSize({ width: 1440, height: 900 })
      return { reviewBoard }
    },
    exercise: async () => {
      await page.goto('/')
      return page.locator('[data-running-progress="signal-field"]').evaluate((element) => {
        const visual = element
          .querySelector<HTMLElement>('[data-running-visual]')
          ?.getBoundingClientRect()
        const timing = element.querySelector<HTMLElement>('p')?.getBoundingClientRect()
        const tracks = element.querySelector<HTMLElement>('[data-running-part="signal-tracks"]')
        const progress = element.getBoundingClientRect()
        return {
          visualWidth: visual?.width ?? 0,
          visualTop: visual?.top ?? 0,
          timingWidth: timing?.width ?? 0,
          timingTop: timing?.top ?? 0,
          progressWidth: progress.width,
          tracksDisplay: tracks ? getComputedStyle(tracks).display : 'none',
        }
      })
    },
    verify: (geometry) => {
      expect(geometry.tracksDisplay).toBe('flex')
      expect(geometry.visualWidth).toBeGreaterThan(geometry.progressWidth * 0.9)
      expect(geometry.timingTop).toBeGreaterThan(geometry.visualTop)
      expect(geometry.timingWidth).toBeLessThan(geometry.visualWidth)
    },
  }))

test('keeps the animation demo legible in a portrait panel', ({ page }) =>
  mint({
    setup: async () => {
      const panel = {
        id: 'portrait-motion-review',
        label: 'Motion review',
        type: 'pipeline-animation-demo',
        running_animation: 'radial',
        position: { x: 0, y: 0, w: 1, h: 12 },
      }
      await stubDashboard(page, { panels: [panel] })
      await page.setViewportSize({ width: 2400, height: 1200 })
      return { panel }
    },
    exercise: async () => {
      await page.goto('/')
      return page.locator('[data-panel-id="portrait-motion-review"]').evaluate((panel) => {
        const label = panel.querySelector('h2')?.getBoundingClientRect()
        const status = panel.querySelector('[class*="status"]')
        return {
          fits: panel.scrollHeight <= panel.clientHeight,
          labelHeight: label?.height ?? 0,
          labelWidth: label?.width ?? 0,
          status: status?.textContent,
        }
      })
    },
    verify: (presentation) => {
      expect(presentation.fits).toBe(true)
      expect(presentation.labelHeight).toBeGreaterThan(presentation.labelWidth)
      expect(presentation.status).toContain('Running')
    },
  }))

test('keeps the showcase signal-field visual inside its three-row panel', ({ page }) =>
  mint({
    setup: async () => {
      const showcaseBoard = {
        panels: [
          {
            id: 'showcase-signal-field',
            type: 'pipeline-animation-demo',
            running_animation: 'signal-field',
            position: { x: 7, y: 6, w: 5, h: 3 },
          },
        ],
      }
      await stubDashboard(page, showcaseBoard, 'animation-showcase')
      await page.setViewportSize({ width: 1440, height: 900 })
      return { showcaseBoard }
    },
    exercise: async () => {
      await page.goto('/')
      return page.locator('[data-running-progress="signal-field"]').evaluate((element) => {
        const panel = element.closest<HTMLElement>('[data-panel]')
        const visual = element.querySelector<HTMLElement>('[data-running-visual]')
        const tracks = element.querySelector<HTMLElement>('[data-running-part="signal-tracks"]')
        return {
          panelBottom: panel?.getBoundingClientRect().bottom ?? 0,
          visualBottom: visual?.getBoundingClientRect().bottom ?? 0,
          panelFits: panel ? panel.scrollHeight <= panel.clientHeight : false,
          tracksDisplay: tracks ? getComputedStyle(tracks).display : 'none',
        }
      })
    },
    verify: (geometry) => {
      expect(geometry.visualBottom).toBeLessThanOrEqual(geometry.panelBottom)
      expect(geometry.panelFits).toBe(true)
      expect(geometry.tracksDisplay).toBe('flex')
    },
  }))

const runningBuild = { status: 'running', label: 'Running' } as const
const failedBuild = { status: 'failed', label: 'Failed' } as const
type BuildUpdate = typeof runningBuild | typeof failedBuild

async function arrangeBuildMotion(page: Page, reducedMotion: 'reduce' | 'no-preference') {
  const id = 'moving-build'
  const running = runningPipelineEnvelope(id)
  const response: { status: 'passed' | BuildUpdate['status'] } = { status: 'passed' }
  const branch = 'main'
  await page.clock.install()
  await page.emulateMedia({ reducedMotion })
  await page.setViewportSize({ width: 1440, height: 900 })
  await stubDashboard(page, {
    panels: [
      {
        id,
        type: 'pipeline-status',
        refresh: '1s',
        running_refresh: '1s',
        running_animation: 'telemetry-bloom',
        position: { x: 0, y: 0, w: 2, h: 5 },
      },
    ],
  })
  await page.route('**/api/panel/**', (route) =>
    route.fulfill({
      json: {
        ...running,
        link: 'https://example.com/build',
        signal: {
          ...running.signal,
          status: response.status,
          branch,
          testResults: {
            state: 'ok',
            observedAt: running.observedAt,
            signal:
              response.status === 'running'
                ? { type: 'test-count', status: 'pending' }
                : { type: 'test-count', status: 'reported', total: 42 },
          },
        },
      },
    }),
  )
  await page.goto('/')
  const panel = page.locator(`[data-panel-id="${id}"]`)
  const source = panel.getByRole('link', { name: /View source/ })
  await source.focus()
  const selector = `[data-panel-status] > [aria-hidden="true"], [data-panel-meta]:has([title="Branch: ${branch}"])`
  const shared = panel.locator(selector)
  const initial = await shared.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().y),
  )
  return { id, panel, shared, initial, response, selector }
}

type BuildMotion = Awaited<ReturnType<typeof arrangeBuildMotion>>
type MotionSample = { start: number; midpoint: number; animating: boolean }

async function observeBuildCommit({ panel, selector }: BuildMotion, { label }: BuildUpdate) {
  await panel.evaluate(
    (element, { label, selector }) => {
      const observer = new MutationObserver(() => {
        if (!element.querySelector('[data-panel-status]')?.textContent?.includes(label)) return
        observer.disconnect()
        const samples = Array.from(element.querySelectorAll(selector), (shared) => {
          const animation = shared.getAnimations()[0]
          if (animation) {
            animation.pause()
            animation.currentTime = 0
          }
          const start = shared.getBoundingClientRect().y
          if (animation) animation.currentTime = 80
          return {
            start,
            midpoint: shared.getBoundingClientRect().y,
            animating: Boolean(animation),
          }
        })
        const sourceFocused = document.activeElement === element.querySelector('[data-panel-link]')
        element.setAttribute('data-motion-sample', JSON.stringify({ samples, sourceFocused }))
      })
      element.removeAttribute('data-motion-sample')
      observer.observe(element, { subtree: true, childList: true, characterData: true })
    },
    { label, selector },
  )
}

async function buildCommitSamples({
  id,
  panel,
}: BuildMotion): Promise<{ samples: MotionSample[]; sourceFocused: boolean }> {
  const sample = panel.page().locator(`[data-panel-id="${id}"][data-motion-sample]`)
  await sample.waitFor({ state: 'attached' })
  const value = await sample.getAttribute('data-motion-sample')
  if (!value) throw new Error('Missing build commit sample')
  return JSON.parse(value)
}

async function finishBuildGlide({ shared }: BuildMotion) {
  return shared.evaluateAll(async (elements) => {
    await Promise.all(
      elements
        .flatMap((element) => element.getAnimations())
        .map((animation) => {
          animation.play()
          return animation.finished
        }),
    )
    return elements.map((element) => element.getBoundingClientRect().y)
  })
}

async function arrangeBuildMidGlide(page: Page) {
  const build = await arrangeBuildMotion(page, 'no-preference')
  await observeBuildCommit(build, runningBuild)
  build.response.status = runningBuild.status
  await page.clock.fastForward(1000)
  const { samples: running } = await buildCommitSamples(build)
  return { build, running }
}

test('glides the status and branch when a build starts', ({ page }) =>
  mint({
    setup: async () => {
      const build = await arrangeBuildMotion(page, 'no-preference')
      await observeBuildCommit(build, runningBuild)
      return build
    },
    exercise: async (build) => {
      build.response.status = runningBuild.status
      await page.clock.fastForward(1000)
      const commit = await buildCommitSamples(build)
      return { ...commit, destination: await finishBuildGlide(build) }
    },
    verify: ({ samples, destination, sourceFocused }, build) => {
      expect(samples).toHaveLength(2)
      for (const [index, sample] of samples.entries()) {
        expect(sample.animating).toBe(true)
        expect(sample.start).toBeCloseTo(build.initial[index] ?? NaN, 0)
        expect(destination[index]).not.toBeCloseTo(sample.start, 0)
      }
      expect(sourceFocused).toBe(true)
    },
  }))

test('retargets an in-flight glide when a build fails', ({ page }) =>
  mint({
    setup: async () => {
      const state = await arrangeBuildMidGlide(page)
      await observeBuildCommit(state.build, failedBuild)
      return state
    },
    exercise: async ({ build }) => {
      build.response.status = failedBuild.status
      await page.clock.fastForward(1000)
      const commit = await buildCommitSamples(build)
      return { ...commit, destination: await finishBuildGlide(build) }
    },
    verify: ({ samples, destination, sourceFocused }, { build, running }) => {
      const [status] = samples
      expect(running[0]?.animating).toBe(true)
      expect(running[0]?.midpoint).not.toBeCloseTo(build.initial[0] ?? NaN, 0)
      expect(status?.animating).toBe(true)
      expect(status?.start).toBeCloseTo(running[0]?.midpoint ?? NaN, 0)
      expect(destination[0]).toBeCloseTo(build.initial[0] ?? NaN, 0)
      expect(sourceFocused).toBe(true)
    },
  }))

test('cancels an in-flight glide when reduced motion is enabled', ({ page }) =>
  mint({
    setup: () => arrangeBuildMidGlide(page),
    exercise: () => page.emulateMedia({ reducedMotion: 'reduce' }),
    verify: async (_result, { build, running }) => {
      expect(running[0]?.animating).toBe(true)
      const status = build.shared.first()
      await expect.poll(() => status.evaluate((element) => element.getAnimations().length)).toBe(0)
      const destination = await status.evaluate((element) => element.getBoundingClientRect().y)
      expect(destination).not.toBeCloseTo(running[0]?.midpoint ?? NaN, 0)
      await expect(build.panel.locator('[data-panel-status]')).toHaveText(/Running/)
    },
  }))

test('updates a build directly to its new layout under reduced motion', ({ page }) =>
  mint({
    setup: async () => {
      const build = await arrangeBuildMotion(page, 'reduce')
      await observeBuildCommit(build, runningBuild)
      return build
    },
    exercise: async (build) => {
      build.response.status = runningBuild.status
      await page.clock.fastForward(1000)
      return buildCommitSamples(build)
    },
    verify: ({ samples, sourceFocused }, build) => {
      expect(samples).toHaveLength(2)
      expect(samples.map(({ animating }) => animating)).toEqual([false, false])
      expect(samples[0]?.start).not.toBeCloseTo(build.initial[0] ?? NaN, 0)
      expect(sourceFocused).toBe(true)
    },
  }))
