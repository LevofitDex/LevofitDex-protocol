import { useEffect } from 'react'
import { register } from '../config/register'
import { createStore } from './store'

/** JSON-RPC over the fallback list from the chain record. */
export async function rpc<T>(method: string, params: unknown[] = [], signal?: AbortSignal): Promise<T> {
  const urls = register.chain.value!.rpc
  let lastErr: unknown
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
        signal,
      })
      if (!res.ok) throw new Error(`rpc ${res.status}`)
      const j = await res.json()
      if (j.error) throw new Error(j.error.message ?? 'rpc error')
      return j.result as T
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw e
      lastErr = e
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('rpc failed')
}

export interface ChainState {
  block: number | null
  /** blocks per second, measured from our own samples */
  rate: number | null
  gwei: number | null
  ok: boolean
}

export const chainStore = createStore<ChainState>({ block: null, rate: null, gwei: null, ok: true })

/** Renders nothing. Samples the chain every 3 seconds while the tab is visible. */
export function ChainPoller() {
  useEffect(() => {
    let alive = true
    let timer: number | undefined
    const samples: [number, number][] = []
    const tick = async () => {
      if (!alive) return
      if (!document.hidden) {
        try {
          const [b, g] = await Promise.all([rpc<string>('eth_blockNumber'), rpc<string>('eth_gasPrice')])
          const block = parseInt(b, 16)
          samples.push([performance.now(), block])
          while (samples.length > 12) samples.shift()
          let rate: number | null = null
          if (samples.length >= 2) {
            const [t0, b0] = samples[0]
            const [t1, b1] = samples[samples.length - 1]
            if (t1 > t0 && b1 >= b0) rate = (b1 - b0) / ((t1 - t0) / 1000)
          }
          chainStore.set({ block, rate, gwei: parseInt(g, 16) / 1e9, ok: true })
        } catch {
          chainStore.set({ ok: false })
        }
      }
      timer = window.setTimeout(tick, 3000)
    }
    void tick()
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [])
  return null
}
