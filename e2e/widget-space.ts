import { expect, type Locator } from '@playwright/test'

export async function sizeWidgetSlot(panel: Locator, width: number) {
  await panel.evaluate((node, width) => {
    node.style.width = `${width}px`
    node.style.height = '194px'
  }, width)
}

export async function sizeWidget(panel: Locator, reading: Locator, width: number) {
  await sizeWidgetSlot(panel, width)
  await reading.evaluate((node) => {
    Object.assign(node.style, { position: 'fixed', bottom: '2px', left: '20px' })
  })
}

export async function expectWidgetSpace(panel: Locator, reading: Locator) {
  const geometry = await panel.evaluate((node) => {
    const content = node.querySelector('[data-panel-content]')
    const frame = node.querySelector('iframe')
    if (!content || !frame) throw Error('Missing widget frame')
    const rect = frame.getBoundingClientRect()
    return {
      height: rect.height,
      width: rect.width,
      available: node.clientWidth,
      bottom: node.getBoundingClientRect().top + node.clientTop + node.clientHeight - rect.bottom,
      scroll: content.scrollHeight - content.clientHeight,
      unobstructed: [rect.left + 0.5, rect.right - 0.5].every(
        (x) => document.elementFromPoint(x, rect.bottom - 0.5) === frame,
      ),
    }
  })
  expect(geometry.height).toBeGreaterThan(97)
  expect(geometry.width).toBe(geometry.available)
  expect(Math.abs(geometry.bottom)).toBeLessThan(1)
  expect(geometry.scroll).toBe(0)
  expect(geometry.unobstructed).toBe(true)
  await expect(reading).toBeInViewport({ ratio: 1 })
}

export async function expectWidgetHeader(panel: Locator, evidence: Locator, width: number) {
  await expect(evidence).toBeInViewport({ ratio: 1 })
  if (width !== 796) return
  const title = await panel.getByRole('heading').boundingBox()
  const status = await evidence.boundingBox()
  if (!title || !status) throw Error('Missing widget header')
  expect(status.y).toBeLessThan(title.y + title.height)
}

export function buildDetailBounds(panel: Locator) {
  return panel.evaluate((node) => {
    const status = node.querySelector('[data-panel-status]')?.getBoundingClientRect()
    const frame = node.querySelector('iframe')?.getBoundingClientRect()
    if (!status || !frame) throw Error('Missing build status or detail frame')
    return {
      statusRight: status.right,
      statusBottom: status.bottom,
      frameLeft: frame.left,
      frameTop: frame.top,
    }
  })
}
