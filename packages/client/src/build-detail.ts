export function restoreBuildFocus(block: HTMLElement) {
  if (!block.contains(document.activeElement)) return
  const host = block.closest('section')
  const target = host?.querySelector<HTMLElement>('[data-panel-action=source]') ?? host
  target?.focus()
}

// Reports scroll independently. Reserve their context and the first result,
// even when someone has scrolled down or opened a long report.
function firstReportFits(reports: HTMLElement | null) {
  if (!reports) return true
  const result = reports.querySelector('[data-panel-report]')
  if (!result) return reports.scrollHeight <= reports.clientHeight + 1
  return (
    result.getBoundingClientRect().bottom + reports.scrollTop <=
    reports.getBoundingClientRect().bottom + 1
  )
}

export type DetailPlacement = 'full' | 'compact' | 'too-small'

export function fitsInside(box: HTMLElement, tolerance = 0) {
  return (
    box.scrollWidth <= box.clientWidth + tolerance &&
    box.scrollHeight <= box.clientHeight + tolerance
  )
}

/** Try each layout without moving a live iframe between parents. */
export function fitBuildDetail(block: HTMLElement, allowCompact = false): DetailPlacement {
  const panel = block.closest('section')
  const native = panel?.querySelector<HTMLElement>('[data-panel-content]')
  if (!panel || !native) return 'too-small'
  const reports = native.querySelector<HTMLElement>('[data-panel-reports]')
  const offset = reports?.scrollTop
  try {
    const nativeFits = () =>
      fitsInside(native, 1) && fitsInside(panel, 1) && firstReportFits(reports)
    const status = native.querySelector('[data-panel-status]')
    if (status) {
      if (block.dataset.buildLayout !== 'beside') block.dataset.buildLayout = 'beside'
      if (nativeFits() && fitsInside(block)) return 'full'
    }
    delete block.dataset.buildLayout
    if (nativeFits() && fitsInside(block)) return 'full'
    if (allowCompact && status) {
      block.dataset.buildLayout = 'compact'
      if (nativeFits()) return 'compact'
      delete block.dataset.buildLayout
    }
    return 'too-small'
  } finally {
    // A wider trial can temporarily fit the entire report and reset its scroll.
    if (reports && offset) reports.scrollTop = offset
  }
}

export function observeBuildDetail(block: HTMLElement, beside: boolean, measure: () => void) {
  // Relayout inside a ResizeObserver callback can send a loop error to the
  // widget's own observer. Try columns in the next animation frame.
  let frame = 0
  const schedule = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  }
  const observer = new ResizeObserver(beside ? schedule : measure)
  observer.observe(block)
  const panel = block.closest('section')
  if (panel) {
    observer.observe(panel)
    for (const node of panel.querySelectorAll(
      '[data-panel-content], [data-panel-status], [data-panel-anchor], [data-panel-meta], [data-panel-reports]',
    ))
      observer.observe(node)
  }
  if (!beside) delete block.dataset.buildLayout
  measure()
  return () => {
    observer.disconnect()
    if (beside) cancelAnimationFrame(frame)
  }
}
