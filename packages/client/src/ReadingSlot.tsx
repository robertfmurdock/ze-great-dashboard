import {
  type DetailReading,
  dashboardMode,
  readingDetail,
} from '@ze-great-dashboard/shared/browser'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fitBuildDetail, observeBuildDetail, restoreBuildFocus } from './build-detail.ts'
import styles from './PipelinePanel.module.css'
import type { PanelProps } from './panel-props.ts'
import { WidgetFrame } from './RemotePanel.tsx'

export function ReadingSlot({
  data,
  label,
  ...props
}: PanelProps & { data: DetailReading; label: string }) {
  const { panel, prerelease, updateHealth, rejectedPipeline } = props
  const position = panel.position
  const grant = panel.contributors_widget ?? readingDetail(panel)?.module
  const widget = useMemo(
    () =>
      grant && {
        url: grant.url,
        integrity: grant.integrity,
        security_policy: grant.security_policy,
      },
    [grant],
  )
  if (
    !widget ||
    panel.widget ||
    updateHealth ||
    rejectedPipeline ||
    dashboardMode(prerelease).widgets !== 'enabled' ||
    (position && (position.w < 4 || position.h < 4))
  )
    return null
  return (
    <SlotRow beside={panel.detail_placement === 'beside-status'}>
      <WidgetFrame
        {...props}
        widget={widget}
        data={data}
        title={`${label} for ${panel.label ?? panel.id}`}
      >
        {(frame, failure) => (failure ? <strong role="alert">⚠ {failure}</strong> : frame)}
      </WidgetFrame>
    </SlotRow>
  )
}

function SlotRow({ children, beside }: { children: React.ReactNode; beside: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fits, setFits] = useState(false)
  useLayoutEffect(() => {
    const row = ref.current
    const panel = row?.closest('section')
    const content = panel?.querySelector<HTMLElement>('[data-panel-content]')
    const status = content?.querySelector<HTMLElement>('[data-panel-status]')
    if (!row || !content || !status || !panel) return
    const measure = () => {
      // Try the fixed row without loading a frame or leaving an empty gap on fallback.
      row.hidden = false
      const wideEnough = () => row.clientWidth >= 12 * parseFloat(getComputedStyle(row).fontSize)
      if (beside) {
        const visible = fitBuildDetail(row, wideEnough) !== 'too-small'
        if (!visible) restoreBuildFocus(row)
        row.hidden = !visible
        setFits(visible)
        return
      }
      const box = row.getBoundingClientRect()
      const bounds = content.getBoundingClientRect()
      const evidence = row.parentElement?.getBoundingClientRect()
      const first = evidence?.height ? evidence.top : box.top
      const visible =
        wideEnough() &&
        box.bottom <= bounds.bottom + 1 &&
        box.right <= bounds.right + 1 &&
        first >= status.getBoundingClientRect().bottom - 1 &&
        content.scrollHeight <= content.clientHeight + 1
      row.hidden = !visible
      setFits(visible)
    }
    return observeBuildDetail(row, beside, measure)
  })
  return (
    <div ref={ref} className={styles.slot}>
      <span>External</span>
      {fits && children}
    </div>
  )
}
