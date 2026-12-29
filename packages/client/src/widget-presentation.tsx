import {
  approvedDisplay,
  dashboardMode,
  type Panel,
  readingDetail,
  readWidgetManifest,
  requestDetail,
  type SecurityDetailsResponse,
  type SessionWidget,
  sameWidgetBinding,
} from '@ze-great-dashboard/shared/browser'
import { commitFields } from './commit-fields.ts'
import { DisabledWidget, RemotePanel } from './RemotePanel.tsx'
import type { ClientBoard } from './useBoardConfig.ts'
import { requestApproval } from './useWidgetReadings.ts'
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
  readingAllowed,
  widgetEvidence,
  widgetRequests,
}: {
  board: ClientBoard
  prerelease: boolean | undefined
  widgetRequests?: SecurityDetailsResponse['widgetRequests']
  readingAllowed?: ((panel: Panel) => boolean) | undefined
  widgetEvidence: ReadonlyMap<Panel, WidgetEvidence> | undefined
}) {
  const { Permissions, notice } = widgetPresentation(prerelease)
  const entries = board.panels.flatMap((panel) => {
    const detail = requestDetail(panel)
    const request = panel.request_widget ?? detail?.request
    const manifest = request && readWidgetManifest(request.manifest)
    const name = panel.label ?? panel.id
    const transferFields = detail?.transfer && commitFields(detail.transfer)
    const widget =
      panel.widget ?? panel.contributors_widget ?? readingDetail(panel)?.module ?? manifest?.widget
    const reading = panel.contributors_widget ? 'contributors' : readingDetail(panel)?.reading
    if (!widget && !panel.page) return []
    const grant =
      request &&
      widgetRequests?.find(
        (item) =>
          item.panel === panel.id &&
          sameWidgetBinding(item, request) &&
          (detail?.transfer
            ? Boolean(item.transfer && item.transfer === requestApproval(detail))
            : item.transfer === undefined),
      )
    const kind =
      reading === 'contributors'
        ? 'Head commit contributors'
        : reading === 'check-progress'
          ? 'Check progress'
          : reading
            ? 'Head commit fields'
            : detail
              ? `${detail.label} · ${detail.transfer ? 'Build transfer' : 'Independent request'}`
              : 'Whole panel'
    const title = `${name} · ${kind}`
    return [
      <section key={panel.id} aria-label={title}>
        <h4>{title}</h4>
        {detail?.transfer ? (
          <p>
            With approval the module can receive {transferFields} when available and send this data
            to the endpoint. No email addresses or run identifiers are supplied.
          </p>
        ) : (
          detail && <p>No build reading is sent to this request module.</p>
        )}
        {request && board.watchGroups && Object.hasOwn(board.watchGroups, panel.id) && (
          <p>
            Shared polling approved when this board loaded. Matching subscriptions on this board can
            receive one response.
          </p>
        )}
        {widget ? (
          <Permissions
            name={name}
            widget={widget}
            request={request}
            approved={request ? widgetRequests && Boolean(grant) : readingAllowed?.(panel)}
            anonymous={grant?.anonymous}
            imageReason={manifest?.images?.reason}
            transferFields={transferFields}
            imageOrigins={widgetRequests && (grant?.imageOrigins ?? [])}
            reading={reading}
            evidence={widgetEvidence?.get(panel)}
          />
        ) : panel.page && prerelease ? (
          <DisplayPermissions page={panel.page} evidence={widgetEvidence?.get(panel)} />
        ) : (
          <DisabledPermissions />
        )}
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
  transferFields: string | undefined
  request?: Panel['request_widget']
  imageReason?: string
  imageOrigins?: string[]
  anonymous?: boolean
  approved?: boolean
  reading: NonNullable<ReturnType<typeof readingDetail>>['reading'] | undefined
  name: string
  widget: SessionWidget
  evidence: WidgetEvidence | undefined
}

function DisplayPermissions({
  page,
  evidence,
}: {
  page: NonNullable<Panel['page']>
  evidence: WidgetEvidence | undefined
}) {
  const grant = approvedDisplay(page)
  const check = !grant?.integrity
    ? 'HTML check off'
    : evidence?.state === 'ready'
      ? 'HTML download matched'
      : evidence?.failure === 'pageCheck'
        ? 'HTML check failed'
        : 'HTML match unconfirmed'
  return (
    <>
      <p>
        Display only · <code>{page.url}</code>. No Dashboard readings, board configuration, viewer
        identity or proxy access are granted. The publisher sees your visit and controls
        dependencies, storage, sessions and network access.
      </p>
      {grant ? (
        <p>
          {check}. Dashboard cannot verify the navigation or dependencies.{' '}
          <a href={grant.policy_url} target="_blank" rel="noreferrer">
            Publisher policy (external, unverified)
          </a>
        </p>
      ) : (
        <p>Page approval unconfirmed.</p>
      )}
      {evidence?.failure && <strong>⚠ {failures[evidence.failure]}</strong>}
    </>
  )
}
function DisabledPermissions() {
  return <p>Widget disabled. This page does not run the module or send it readings.</p>
}

function EnabledPermissions({
  name,
  widget,
  evidence,
  reading,
  request,
  approved,
  anonymous,
  imageReason,
  transferFields,
  imageOrigins,
}: WidgetEntry) {
  const failure = evidence?.failure
  return (
    <>
      {failure && <strong>⚠ {failures[failure]}</strong>}
      {request ? (
        <p>
          Code from <code>{widget.url}</code>
          {widget.imports?.map((file) => (
            <span key={file.url}>
              {' '}
              and <code>{file.url}</code>
              {file.name && ` (${file.name})`}
            </span>
          ))}
          . Trust every listed code publisher with the full response, including private readings.
          Script requests can carry data in URLs. Publishers control caching and can observe your
          network address and actions. Removing a file may leave cached or running code. This widget
          uses <code>{request.endpoint}</code> with resource label{' '}
          <strong>{request.resource}</strong>.{' '}
          {approved === undefined
            ? 'Current grants unavailable.'
            : approved
              ? anonymous
                ? 'Access approved. No server bearer attached.'
                : 'Access approved. Server bearer attached.'
              : 'Access denied.'}{' '}
          With access, the widget and every board viewer can send any POST body and inspect the
          complete JSON response, including errors and extra fields. Only the upstream service
          limits what these requests can do.{' '}
          {widget.mode === 'page'
            ? 'The HTML check covers only a separate download. It cannot verify the navigation or dependencies. Everyone deploying to this origin controls code, storage and network access. The page can use publisher sessions and forward the full reply anywhere.'
            : 'The frame can load pinned scripts from those publishers.'}{' '}
          Trust the author to handle and share data appropriately.
        </p>
      ) : (
        <>
          <p>
            {approved ? 'Reading access approved.' : '⚠ Widget access denied. No reading is sent.'}{' '}
            Code from <code>{new URL(widget.url).origin}</code>{' '}
            {approved ? 'can read' : 'would receive'}{' '}
            {reading === 'check-progress'
              ? 'only completed and total selected check counts. No check names, results, summaries or contributor details are supplied.'
              : reading === 'contributors'
                ? 'only the head commit author and co-author names. No email addresses, identifiers or pipeline details are supplied.'
                : reading
                  ? `only ${commitFields(reading)} when available. No email addresses or run identifiers are supplied.`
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
      {imageReason && (
        <div>
          <p>
            Running frame images:{' '}
            {imageList(evidence?.state === 'ready' ? evidence.imageOrigins : undefined)}
          </p>
          <p>New frame images: {imageList(imageOrigins)}</p>
          <p>Author’s reason: {imageReason}</p>
          <p>
            Image URLs can send {transferFields && `${transferFields} as well as `}the entire
            private response to each provider, even when an image fails. Other tenants on shared
            hosts may receive it. Reload the board to apply grant changes.
          </p>
        </div>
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
      stores or forwards data even if the display fails. Board viewers can inspect the original
      readings. Only use widgets from authors you trust.
    </p>
  )
}

function imageList(origins?: string[]) {
  return origins ? origins.join(', ') || 'blocked' : 'unavailable'
}
