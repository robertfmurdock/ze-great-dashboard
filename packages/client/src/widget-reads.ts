import {
  type ClientEnv,
  type Panel,
  parseDuration,
  pollingDefaults,
  publicWidgetBinding,
} from '@ze-great-dashboard/shared/browser'
import { type DashboardAuth, dashboardFetch } from './dashboard-fetch.ts'
import type { ClientBoard } from './useBoardConfig.ts'

type Binding = NonNullable<Panel['request_widget']>
type Recipient = Pick<Panel, 'id' | 'type'>
type Receive = (value: { state: 'received'; result: unknown } | { state: 'error' }) => void
export type Watch = (body: string, receive: Receive) => () => void
export type WidgetReads = ReturnType<typeof widgetReads>

export async function requestWidget(
  { env, auth }: { env: ClientEnv; auth?: DashboardAuth },
  panel: Recipient,
  binding: Binding,
  body: string,
  signal: AbortSignal,
  { watch, transfer }: { watch?: string; transfer?: string | undefined } = {},
) {
  const response = await dashboardFetch(
    env,
    `${env.proxyPath}/widget/${encodeURIComponent(env.board)}/${encodeURIComponent(panel.id)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(7500)]),
      body: JSON.stringify({
        ...publicWidgetBinding(binding),
        embedded: panel.type === 'pipeline-status' ? true : undefined,
        body,
        watch,
        transfer,
      }),
    },
    globalThis.fetch,
    { accessToken: auth?.accessToken },
  )
  if (!response.ok) throw new Error()
  const reply = await response.json()
  if (reply?.state !== 'received' || !Object.hasOwn(reply, 'result') || reply.watch !== watch)
    throw new Error()
  return reply.result
}

// The lifetime of this map is one loaded board in one viewer's document.
export function widgetReads(board: ClientBoard, env: ClientEnv, auth?: DashboardAuth) {
  const schedules = new Map<string, ReturnType<typeof schedule>>()
  const refresh = parseDuration(board.refresh ?? '') ?? pollingDefaults.refreshMillis
  const delay = Math.max(3000, Math.min(2147483647, refresh))

  function schedule(key: string, group: string, binding: Binding, body: string) {
    const members = new Map<Receive, { panel: Recipient; transfer: string | undefined }>()
    const controller = new AbortController()
    let timer: number | undefined
    async function poll() {
      const leader = members.values().next().value
      if (!leader) return
      const reply = await requestWidget(
        { env, auth },
        leader.panel,
        binding,
        body,
        controller.signal,
        {
          watch: group,
          transfer: leader.transfer,
        },
      ).then(
        (result) => ({ state: 'received' as const, result }),
        () => ({ state: 'error' as const }),
      )
      for (const receive of members.keys()) receive(reply)
      // No retained result. Anyone joining after settlement waits for this timer.
      if (members.size) timer = window.setTimeout(poll, delay)
    }
    return (panel: Recipient, receive: Receive, transfer?: string) => {
      members.set(receive, { panel, transfer })
      if (members.size === 1) void poll()
      return () => {
        if (!members.delete(receive) || members.size) return
        schedules.delete(key)
        controller.abort()
        window.clearTimeout(timer)
      }
    }
  }
  return (panel: Recipient, binding: Binding, transfer?: string): Watch | undefined => {
    const groups = board.watchGroups
    if (!groups || !Object.hasOwn(groups, panel.id)) return
    const group = groups[panel.id]
    if (!group) return
    return (body, receive) => {
      if (body.length > 8192) {
        receive({ state: 'error' })
        return () => {}
      }
      const key = JSON.stringify([group, publicWidgetBinding(binding), body])
      let subscribe = schedules.get(key)
      if (!subscribe) {
        subscribe = schedule(key, group, binding, body)
        schedules.set(key, subscribe)
      }
      return subscribe(panel, receive, transfer)
    }
  }
}
