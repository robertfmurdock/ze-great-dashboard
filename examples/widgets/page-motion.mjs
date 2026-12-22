// Call once when the page receives its resource, before starting animation.
export function pageMotion(port, { motionPaused }) {
  if (typeof motionPaused !== 'boolean') return undefined

  const listeners = new Set()
  port.addEventListener('message', ({ data }) => {
    if (typeof data?.motionPaused !== 'boolean' || data.motionPaused === motionPaused) return
    motionPaused = data.motionPaused
    for (const notify of listeners) notify(motionPaused)
  })
  port.postMessage('watch-motion')

  return (notify) => {
    listeners.add(notify)
    notify(motionPaused)
  }
}
