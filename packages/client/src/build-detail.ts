export function restoreBuildFocus(block: HTMLElement) {
  if (!block.contains(document.activeElement)) return
  const host = block.closest('section')
  const target = host?.querySelector<HTMLElement>('[data-panel-action=source]') ?? host
  target?.focus()
}

// Reports scroll independently. Reserve their context and the first result,
// even when someone has scrolled down or opened a long report.
function firstReportFits(native: HTMLElement) {
  const reports = native.querySelector<HTMLElement>('[data-panel-reports]')
  const result = reports?.querySelector('[data-panel-report]')
  if (!reports) return true
  if (!result) return reports.scrollHeight <= reports.clientHeight + 1
  return (
    result.getBoundingClientRect().bottom + reports.scrollTop <=
    reports.getBoundingClientRect().bottom + 1
  )
}

export type DetailPlacement = 'full' | 'compact' | 'too-small'

/** Try each layout without moving a live iframe between parents. */
export function fitBuildDetail(
  block: HTMLElement,
  blockFits: () => boolean,
  allowCompact = false,
): DetailPlacement {
  const panel = block.closest('section')
  const native = panel?.querySelector<HTMLElement>('[data-panel-content]')
  if (!panel || !native) return 'too-small'
  const nativeFits = () =>
    native.scrollWidth <= native.clientWidth + 1 &&
    native.scrollHeight <= native.clientHeight + 1 &&
    panel.scrollWidth <= panel.clientWidth + 1 &&
    panel.scrollHeight <= panel.clientHeight + 1 &&
    firstReportFits(native)
  delete block.dataset.compactDetail
  const status = native.querySelector('[data-panel-status]')
  if (status) {
    block.dataset.besideStatus = ''
    if (nativeFits() && blockFits()) return 'full'
  }
  delete block.dataset.besideStatus
  if (nativeFits() && blockFits()) return 'full'
  // The compact row gives the facts full width. Keep scrollable reports in
  // their regular layout so they retain their own overflow and keyboard access.
  if (allowCompact && status && !native.querySelector('[data-panel-reports]')) {
    block.dataset.compactDetail = ''
    if (nativeFits()) return 'compact'
    delete block.dataset.compactDetail
  }
  return 'too-small'
}

export function observeBuildDetail(
  block: HTMLElement,
  beside: boolean,
  measure: () => void,
  minimum?: HTMLElement,
) {
  // Relayout inside a ResizeObserver callback can send a loop error to the
  // widget's own observer. Size the live frame before resize delivery instead.
  let frame = 0
  const schedule = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  }
  const observer = new ResizeObserver(beside ? schedule : measure)
  if (minimum) {
    observer.observe(block)
    observer.observe(minimum)
  }
  const panel = block.closest('section')
  if (panel && (beside || !minimum)) {
    observer.observe(panel)
    for (const node of panel.querySelectorAll(
      '[data-panel-content], [data-panel-status], [data-panel-anchor], [data-panel-meta], [data-panel-reports]',
    ))
      observer.observe(node)
  }
  if (beside) window.addEventListener('resize', measure)
  measure()
  return () => {
    observer.disconnect()
    if (beside) {
      window.removeEventListener('resize', measure)
      cancelAnimationFrame(frame)
      delete block.dataset.besideStatus
      delete block.dataset.compactDetail
    }
  }
}
