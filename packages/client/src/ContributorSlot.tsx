import {
  type ContributorNames,
  dashboardMode,
  type PipelineStatus,
} from '@ze-great-dashboard/shared/browser'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import styles from './PipelinePanel.module.css'
import type { PanelProps } from './panel-props.ts'
import { WidgetFrame } from './RemotePanel.tsx'

export function ContributorSlot({
  evidence,
  ...props
}: PanelProps & { evidence: PipelineStatus['contributors'] }) {
  const { panel, prerelease, updateHealth, rejectedPipeline } = props
  const position = panel.position
  const grant = panel.contributors_widget
  const widget = useMemo(
    () =>
      grant && {
        url: grant.url,
        integrity: grant.integrity,
        security_policy: grant.security_policy,
      },
    [grant],
  )
  const names = useMemo<ContributorNames | undefined>(
    () =>
      evidence?.state === 'complete'
        ? { author: evidence.author, coAuthors: [...evidence.coAuthors] }
        : undefined,
    [evidence],
  )
  if (
    !widget ||
    !names ||
    !panel.contributors ||
    panel.widget ||
    updateHealth ||
    rejectedPipeline ||
    dashboardMode(prerelease).widgets !== 'enabled' ||
    (position && (position.w < 4 || position.h < 4))
  )
    return null
  return (
    <SlotRow>
      <WidgetFrame
        {...props}
        widget={widget}
        data={names}
        title={`Head commit contributors for ${panel.label ?? panel.id}`}
      >
        {(frame, failure) => (failure ? <strong role="alert">⚠ {failure}</strong> : frame)}
      </WidgetFrame>
    </SlotRow>
  )
}

function SlotRow({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fits, setFits] = useState(false)
  useLayoutEffect(() => {
    const row = ref.current
    const content = row?.closest<HTMLElement>('[data-panel-content]')
    const status = content?.querySelector<HTMLElement>('[data-panel-status]')
    const panel = content?.parentElement
    if (!row || !content || !status || !panel) return
    const measure = () => {
      // Try the fixed row without loading a frame or leaving an empty gap on fallback.
      row.hidden = false
      const box = row.getBoundingClientRect()
      const bounds = content.getBoundingClientRect()
      const evidence = row.parentElement?.getBoundingClientRect()
      const first = evidence?.height ? evidence.top : box.top
      const visible =
        box.width >= 12 * parseFloat(getComputedStyle(row).fontSize) &&
        box.bottom <= bounds.bottom + 1 &&
        box.right <= bounds.right + 1 &&
        first >= status.getBoundingClientRect().bottom - 1 &&
        content.scrollHeight <= content.clientHeight + 1
      row.hidden = !visible
      setFits(visible)
    }
    const observer = new ResizeObserver(measure)
    for (const element of [
      panel,
      content,
      status,
      ...content.querySelectorAll('[data-panel-anchor], [data-panel-meta]'),
    ])
      observer.observe(element)
    measure()
    return () => observer.disconnect()
  })
  return (
    <div ref={ref} className={styles.slot}>
      <span>External</span>
      {fits && children}
    </div>
  )
}
