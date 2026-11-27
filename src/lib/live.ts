import { useEffect } from 'react'
import { register } from '../config/register'
import { createStore } from './store'
import { useBoard, usePoll } from './market'

/** Live spot price of the active pool (DexScreener, every 10s). Shared by chart, top bar and nav. */
export const liveStore = createStore<{ poolId: string | null; price: number | null }>({ poolId: null, price: null })

async function fetchLive(token: string, poolId: string, signal: AbortSignal): Promise<number | null> {
  const base = register.ownTokenSource.value
  if (!base) return null
  const res = await fetch(`${base}${token}`, { signal })
  if (!res.ok) throw new Error(`live ${res.status}`)
  const json = await res.json()
  const pairs: any[] = Array.isArray(json) ? json : Array.isArray(json?.pairs) ? json.pairs : []
  const exact = pairs.find((p) => String(p.pairAddress).toLowerCase() === poolId.toLowerCase())
  const best = exact ?? [...pairs].sort((a, b) => (b?.liquidity?.usd ?? 0) - (a?.liquidity?.usd ?? 0))[0]
  const n = Number(best?.priceUsd)
  return isFinite(n) ? n : null
}

/** Renders nothing. Keeps liveStore current for whichever pool is active. */
export function LivePoller() {
  const { active } = useBoard()
  const token = active?.token ?? null
  const poolId = active?.poolId ?? null
  const feed = usePoll<number | null>(
    (s) => (token && poolId ? fetchLive(token, poolId, s) : Promise.resolve(null)),
    null,
    !!token && !!poolId,
    10_000,
  )
  useEffect(() => {
    liveStore.set({ poolId, price: null })
  }, [poolId])
  useEffect(() => {
    if (feed.data != null) liveStore.set({ poolId, price: feed.data })
  }, [feed.data, poolId])
  return null
}

/** Live price when it belongs to the pool, otherwise the board price. */
export function useActivePrice(): number | null {
  const { active } = useBoard()
  const live = liveStore.use()
  if (!active) return null
  return live.poolId === active.poolId && live.price != null ? live.price : active.price
}

/** Volatility of the active chart, written by ChartPanel and read by the terminal top bar. */
export const volStore = createStore<{ poolId: string | null; sigma: number | null }>({ poolId: null, sigma: null })
