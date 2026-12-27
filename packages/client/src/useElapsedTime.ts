import { useMemo, useSyncExternalStore } from 'react'

type Cadence = 'minute' | 'exchange' | 'field' | 'readout' | 'inline'

export function useElapsedTime(start: number, cadence: Cadence, estimate?: number) {
  const clock = useMemo(() => elapsedClock(start, cadence, estimate), [start, cadence, estimate])
  return useSyncExternalStore(clock.subscribe, clock.snapshot)
}

function elapsedClock(start: number, cadence: Cadence, estimate?: number) {
  // A new reading needs a current first sample even if the previous clock was idle.
  let sample: number | undefined
  const snapshot = () => (sample ??= Date.now() - start)
  function subscribe(notify: () => void) {
    if (!Number.isFinite(start)) return () => {}
    let timer: number | undefined
    function schedule() {
      const elapsed = snapshot()
      const delay = nextDelay(elapsed, cadence, estimate)
      if (delay === undefined) return
      const due = start + elapsed + delay
      timer = window.setTimeout(refresh, Math.max(1, due - Date.now()))
    }
    function refresh() {
      sample = Date.now() - start
      schedule()
      notify()
    }
    function resume() {
      if (document.hidden) return
      window.clearTimeout(timer)
      refresh()
    }
    schedule()
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
    }
  }
  return { snapshot, subscribe }
}

function nextDelay(elapsed: number, cadence: Cadence, estimate?: number) {
  if (cadence === 'minute' || cadence === 'exchange') {
    const period = cadence === 'minute' ? 60_000 : 10_000
    return (Math.floor(elapsed / period) + 1) * period - elapsed
  }
  const advancing = estimate !== undefined && elapsed <= estimate
  // A coarse interval plus a CSS transition produces visible sawtooth motion.
  if (advancing && cadence !== 'readout') return 20
  if (cadence === 'field') return
  const nextSecond = 1000 - (elapsed % 1000)
  return advancing ? Math.min(nextSecond, Math.floor(estimate) + 1 - elapsed) : nextSecond
}
