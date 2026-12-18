import {
  type Board,
  dashboardMode,
  type Panel,
  readWidgetManifest,
  type SecurityDetailsResponse,
  type SessionWidget,
  sameWidgetBinding,
} from '@ze-great-dashboard/shared/browser'
import { DisabledWidget, RemotePanel } from './RemotePanel.tsx'
import { failures, type WidgetEvidence, widgetOrigins } from './widget-session.ts'

const presentations = {
  enabled: { Renderer: RemotePanel, Permissions: EnabledPermissions, notice: <WidgetTrust /> },
  disabled: { Renderer: DisabledWidget, Permissions: DisabledPermissions, notice: null },
}

export function widgetPresentation(prerelease?: boolean) {
  return presentations[dashboardMode(prerelease).widgets]
}

export function WidgetPermissions({
  board,
  prerelease,
  widgetEvidence,
  widgetRequests,
}: {
  board: Board
  prerelease: boolean | undefined
  widgetRequests?: SecurityDetailsResponse['widgetRequests']
  widgetEvidence: ReadonlyMap<Panel, WidgetEvidence> | undefined
}) {
  const { Permissions, notice } = widgetPresentation(prerelease)
  const entries = board.panels.flatMap((panel) => {
    const request = panel.request_widget
    const manifest = request && readWidgetManifest(request.manifest)
    const widget = panel.widget ?? panel.contributors_widget ?? manifest?.widget
    if (!widget) return []
    const name = panel.label ?? panel.id
    const title = `${name} · ${panel.widget || request ? 'Whole panel' : 'Head commit contributors'}`
    return [
      <section key={panel.id} aria-label={title}>
        <h4>{title}</h4>
        <Permissions
          name={name}
          widget={widget}
          request={request}
          approved={
            request &&
            widgetRequests?.some(
              (grant) => grant.panel === panel.id && sameWidgetBinding(grant, request),
            )
          }
          slot={Boolean(panel.contributors_widget)}
          evidence={widgetEvidence?.get(panel)}
        />
      </section>,
    ]
  })
  if (!entries.length) return null
  return (
    <>
      <h3>External widgets</h3>
      {notice}
      {entries}
    </>
  )
}

type WidgetEntry = {
  request?: Panel['request_widget']
  approved?: boolean
  slot: boolean
  name: string
  widget: SessionWidget
  evidence: WidgetEvidence | undefined
}

function DisabledPermissions() {
  return <p>Widget disabled. This page does not run the module or send it readings.</p>
}

function EnabledPermissions({ name, widget, evidence, slot, request, approved }: WidgetEntry) {
  const failure = evidence?.failure
  return (
    <>
      {failure && <strong>⚠ {failures[failure]}</strong>}
      {request ? (
        <p>
          Code from <code>{widget.url}</code>
          {widget.imports?.map((file) => (
            <span key={file.name}>
              {' '}
              and <code>{file.url}</code> ({file.name}
              {file.lazy && ', on demand'})
            </span>
          ))}
          .{' '}
          {widget.imports?.some((file) => file.lazy) && (
            <>
              Your browser contacts the listed publishers directly. A widget can choose which
              optional files to load and when. Even cache checks can reveal your network address,
              actions or information derived from private readings. Trust the author and publishers
              with this signal. Removing a file cannot recall code already running in a tab.{' '}
            </>
          )}
          This widget uses <code>{request.endpoint}</code> with credential label{' '}
          <strong>{request.resource}</strong>.{' '}
          {approved === undefined
            ? 'Current grants unavailable.'
            : approved
              ? 'Access approved.'
              : 'Access denied.'}{' '}
          With access, the widget and every board viewer can send any POST body and inspect the
          complete JSON response, including errors and extra fields. Only the upstream service
          limits what the credential can do. The frame cannot fetch external URLs directly. Trust
          the author to handle and share data appropriately.
        </p>
      ) : (
        <>
          <p>
            Code from <code>{new URL(widget.url).origin}</code> can read{' '}
            {slot
              ? 'only the head commit author and co-author names. No email addresses, identifiers or pipeline details are supplied.'
              : 'the public configuration and the full reading, including source links and error details.'}
          </p>
          <strong>Allowed connections</strong>
          <ul aria-label={`Allowed connections for ${name}`}>
            {widgetOrigins(widget).map((origin) => (
              <li key={origin}>
                <code>{origin}</code>
              </li>
            ))}
          </ul>
        </>
      )}
      {evidence?.policy ? (
        <>
          <p>
            Verified author statement. The dashboard checks the text, but cannot enforce these
            claims.
          </p>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{evidence.policy}</pre>
          <a href={widget.security_policy.url} target="_blank" rel="noreferrer">
            Live author policy (external, may have changed)
          </a>
        </>
      ) : (
        <p>No author policy has been verified.</p>
      )}
    </>
  )
}

function WidgetTrust() {
  return (
    <p>
      Loading a widget alone does not send readings to its host. Its author can write code that
      stores or forwards data even if the display fails. Only use widgets from authors you trust.
    </p>
  )
}
