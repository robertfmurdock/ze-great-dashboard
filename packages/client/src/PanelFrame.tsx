import type { Envelope, Panel, PipelineStatus } from '@ze-great-dashboard/shared/browser'
import { createContext, type ReactNode, useContext } from 'react'
import styles from './PanelFrame.module.css'
import { PanelLayoutMotion } from './PanelLayoutMotion.tsx'
import { panelLayout } from './panel-layout.ts'
import { panelTypeSymbol } from './panel-symbols.ts'

export const ReadingDenied = createContext(false)

type PanelStatusKind = PipelineStatus['status']
type CompactEvidence = { kind: 'short-value'; value: ReactNode } | { kind: 'glyph-only' }

export function PanelHint({
  children,
  className,
  title,
}: {
  children: ReactNode
  className?: string
  title?: string
}) {
  return (
    <p className={`${styles.hint} ${className ?? ''}`} title={title}>
      {children}
    </p>
  )
}

/** A concise metadata row with one visible glyph and the full value retained in the DOM. */
export function PanelMetadata({
  glyph,
  label,
  value,
  compact,
  title,
  observed = false,
  emphasis,
  className,
  motionId,
}: {
  glyph: string
  label: string
  value: ReactNode
  /** A text-light visual alternative; the full value remains available to assistive technology. */
  compact?: CompactEvidence
  title?: string
  observed?: boolean
  emphasis?: 'warning' | 'serious'
  className?: string
  motionId?: string
}) {
  return (
    <p
      className={`${styles.hint} ${observed ? styles.observed : ''} ${emphasis ? styles[emphasis] : ''} ${styles.meta} ${className ?? ''}`}
      data-panel-meta
      data-panel-motion={motionId}
    >
      <span aria-hidden="true">{glyph}</span> <span className="screen-reader-only">{label}: </span>
      <span className={styles.metaValue} title={title}>
        <span className={styles.fullValue}>{value}</span>
        {compact && (
          <span className={styles.compactValue} aria-hidden="true">
            {compact.kind === 'short-value' ? compact.value : null}
          </span>
        )}
      </span>
    </p>
  )
}

/** Stable layout slot for a panel's ordinary readable evidence. */
export function PanelEvidence({
  children,
  className,
  priority = 'secondary',
  anchor,
}: {
  children: ReactNode
  className?: string
  /** Evidence can be intentionally suppressed by a symbol-led compact composition. */
  priority?: 'primary' | 'secondary'
  /** Place this evidence in an opt-in PanelFrame layout slot. */
  anchor?: 'evidence'
}) {
  return (
    <div
      className={`${styles.evidence} ${className ?? ''}`}
      data-panel-evidence
      data-panel-evidence-priority={priority}
      data-panel-anchor={anchor}
    >
      {children}
    </div>
  )
}

export function PanelStatus({
  status,
  emphasis,
  glyph,
  label,
  compactOnly = false,
  motionId,
  disclosure,
}: {
  status?: PanelStatusKind
  emphasis?: 'warning' | 'serious'
  glyph: string
  label: string
  /** Render a compact state only in a portrait tile without changing ordinary cards. */
  compactOnly?: boolean
  motionId?: string
  disclosure?: { target: string; label: string }
}) {
  const className = `${styles.status} ${status ? styles[status] : ''} ${emphasis ? styles[emphasis] : ''} ${compactOnly ? styles.compactOnlyStatus : ''}`
  const content = (
    <>
      {glyph && (
        <span className={styles.statusGlyph} aria-hidden="true" data-panel-motion={motionId}>
          {glyph}
        </span>
      )}
      {glyph && label && ' '}
      <span className="screen-reader-only">{label}</span>
    </>
  )
  return disclosure ? (
    <button
      type="button"
      className={className}
      data-panel-status
      popoverTarget={disclosure.target}
      title={disclosure.label}
      aria-label={`${label} · ${disclosure.label}`}
    >
      {content} <span aria-hidden="true">▾</span>
    </button>
  ) : (
    <p className={className} data-panel-status>
      {content}
    </p>
  )
}

/** A prominent fact or loading message; unlike PanelStatus, this carries no state semantics. */
export function PanelValue({
  children,
  emphasis,
}: {
  children: ReactNode
  emphasis?: 'warning' | 'serious'
}) {
  return <p className={`${styles.status} ${emphasis ? styles[emphasis] : ''}`}>{children}</p>
}

export function PanelFrame({
  panel,
  envelope,
  sourceLink,
  busy,
  attentionActive = false,
  error = false,
  supplement,
  detailAction,
  field,
  layout,
  layoutMotionKey,
  children,
}: {
  panel: Panel
  envelope?: Envelope
  /** Retained source evidence may supply a link without inventing an upstream envelope. */
  sourceLink?: string | null
  /** Override loading semantics for retained, readable evidence. */
  busy?: boolean
  attentionActive?: boolean
  error?: boolean
  supplement?: ReactNode
  detailAction?: ReactNode
  /** Decorative active-run layer. It is intentionally a sibling of readable panel content. */
  field?: ReactNode
  /** Opt-in slots for health panels with a shared identity, state, and evidence band. */
  layout?: 'status-band'
  /** Changing this key moves shared, marked content to its new layout positions. */
  layoutMotionKey?: string
  children: ReactNode
}) {
  if (supplement) layout = undefined
  const denied = useContext(ReadingDenied)
  const density = panel.density ?? 'auto'
  const position = panel.position
  const typeSymbol = panelTypeSymbol(panel.type)
  const shallow = position !== undefined && position.h <= 2
  const short = position !== undefined && position.h <= 3
  return (
    <PanelLayoutMotion layoutKey={layoutMotionKey}>
      {(root) => (
        <section
          ref={root}
          tabIndex={supplement ? -1 : undefined}
          className={`${styles.panel} ${styles[`density-${density}`]} ${shallow ? styles.shallow : ''} ${short ? styles.short : ''} ${error ? styles.error : ''} ${attentionActive ? styles.attentionActive : ''}`}
          id={`panel-${panel.id}`}
          style={panelLayout(panel)}
          aria-busy={busy === true ? true : envelope || busy === false ? undefined : true}
          data-panel
          data-panel-id={panel.id}
          data-panel-position={
            position ? `${position.x},${position.y},${position.w},${position.h}` : undefined
          }
          data-density={density}
          data-shallow={shallow}
          data-short={short}
          data-error={error || undefined}
          data-panel-type={panel.type}
          data-widget={panel.page || panel.widget || panel.request_widget ? true : undefined}
          data-attention-active={attentionActive || undefined}
        >
          {field}
          {detailAction}
          <PanelSourceLink
            panelId={panel.id}
            link={envelope?.link ?? sourceLink}
            motionId={layoutMotionKey === undefined ? undefined : 'source'}
          />
          <div
            className={`${styles.content} ${layout === 'status-band' ? styles.statusBand : ''}`}
            data-panel-content
            data-panel-layout={layout}
          >
            <h2
              className={styles.label}
              data-panel-anchor="identity"
              data-panel-motion={layoutMotionKey === undefined ? undefined : 'title'}
            >
              {typeSymbol && (
                <span
                  className={styles.typeGlyph}
                  aria-hidden="true"
                  title={typeSymbol.label}
                  data-panel-type-glyph
                >
                  {typeSymbol.glyph}
                </span>
              )}
              <span className={styles.identityText} data-panel-identity-text>
                {denied && <strong>⚠ Widget access denied </strong>}
                {panel.label ?? panel.id}
              </span>
            </h2>
            {children}
          </div>
          {supplement}
        </section>
      )}
    </PanelLayoutMotion>
  )
}

function PanelSourceLink({
  panelId,
  link,
  motionId,
}: {
  panelId: string
  link?: string | null
  motionId?: string
}) {
  if (!link) return null

  return (
    <a
      className={styles.sourceAction}
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View source for ${panelId} (opens in a new tab)`}
      title={`View source for ${panelId} (opens in a new tab)`}
      data-panel-action="source"
      data-panel-link
      data-panel-motion={motionId}
    >
      <span aria-hidden="true">↗</span>
      <span className="screen-reader-only">View source</span>
    </a>
  )
}
