import { createContext, useContext, useMemo, useSyncExternalStore } from 'react'

export const MotionPaused = createContext(false)

export function useReducedMotion() {
  const motionPaused = useContext(MotionPaused)
  const system = useMemo(() => systemPreference(), [])
  const systemReducedMotion = useSyncExternalStore(system.subscribe, system.snapshot)
  return motionPaused || systemReducedMotion
}

function systemPreference() {
  const media = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  return {
    snapshot: () => media?.matches ?? false,
    subscribe(notify: () => void) {
      media?.addEventListener?.('change', notify)
      return () => media?.removeEventListener?.('change', notify)
    },
  }
}
