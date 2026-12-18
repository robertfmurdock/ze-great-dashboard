import { createRoot } from 'react-dom/client'
import { WidgetFrame } from '../../packages/client/src/RemotePanel.tsx'

const { widget, optional } = await fetch('/fixture').then((r) => r.json())
let chart
async function exchange(name, signal) {
  if (!optional || name !== optional.name) throw Error('Unknown file')
  chart ??= fetch(optional.url, {
    signal,
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-cache',
    integrity: optional.integrity,
  }).then(async (response) => {
    if (!response.ok) throw Error('Missing chart')
    return response.arrayBuffer()
  })
  return chart
}
createRoot(document.body).render(
  <WidgetFrame
    panel={{ id: 'incident' }}
    widget={widget}
    exchange={exchange}
    data={null}
    title="Incident"
  >
    {(frame, failure) => (failure ? <strong role="alert">{failure}</strong> : frame)}
  </WidgetFrame>,
)
