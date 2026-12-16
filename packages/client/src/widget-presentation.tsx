import { type Board, dashboardMode, type Panel } from '@ze-great-dashboard/shared/browser'
import { DisabledWidget, RemotePanel } from './RemotePanel.tsx'
import { failures, type WidgetFailure, widgetOrigins } from './widget-session.ts'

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
  widgetFailures,
}: {
  board: Board
  prerelease: boolean | undefined
  widgetFailures: ReadonlyMap<Panel, WidgetFailure> | undefined
}) {
  const { Permissions, notice } = widgetPresentation(prerelease)
  const entries = board.panels.flatMap((panel) => {
    if (!panel.widget) return []
    const name = panel.label ?? panel.id
    const title = `${name} · Whole panel`
    return [
      <section key={panel.id} aria-label={title}>
        <h4>{title}</h4>
        <Permissions name={name} widget={panel.widget} failure={widgetFailures?.get(panel)} />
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
  name: string
  widget: NonNullable<Panel['widget']>
  failure: WidgetFailure | undefined
}

function DisabledPermissions() {
  return <p>Widget disabled. This page does not run the module or send it readings.</p>
}

function EnabledPermissions({ name, widget, failure }: WidgetEntry) {
  return (
    <>
      {failure && <strong>⚠ {failures[failure]}</strong>}
      <p>
        Code from <code>{new URL(widget.url).origin}</code> can read the public configuration and
        the full reading, including source links and error details.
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
  )
}

function WidgetTrust() {
  return (
    <>
      <p>
        Loading a widget alone does not send readings to its host. Its author can write code that
        stores or forwards data even if the display fails. Only use widgets from authors you trust.
      </p>
      <p>No author policy has been verified.</p>
    </>
  )
}
