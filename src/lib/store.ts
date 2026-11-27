import { useSyncExternalStore } from 'react'

/** Minimal module-level store: shared by the home preview and the terminal. */
export function createStore<T>(initial: T) {
  let state = initial
  const subs = new Set<() => void>()
  return {
    get: () => state,
    set: (patch: Partial<T>) => {
      state = { ...state, ...patch }
      subs.forEach((s) => s())
    },
    subscribe: (cb: () => void) => {
      subs.add(cb)
      return () => {
        subs.delete(cb)
      }
    },
    use: () => useSyncExternalStore(
      (cb) => {
        subs.add(cb)
        return () => {
          subs.delete(cb)
        }
      },
      () => state,
      () => state,
    ),
  }
}

export type TF = '1m' | '5m' | '15m' | '1h' | '4h' | '1d'
export const TFS: TF[] = ['1m', '5m', '15m', '1h', '4h', '1d']

function loadTf(): TF {
  try {
    const v = window.localStorage.getItem('levofit_tf') as TF | null
    if (v && TFS.includes(v)) return v
  } catch {
    /* storage unavailable */
  }
  return '5m'
}

export interface ChartState {
  /** null = follow the default (own token, else dev placeholder) */
  poolId: string | null
  tf: TF
}

export const chartStore = createStore<ChartState>({ poolId: null, tf: loadTf() })

export function setTf(tf: TF) {
  try {
    window.localStorage.setItem('levofit_tf', tf)
  } catch {
    /* storage unavailable */
  }
  chartStore.set({ tf })
}
