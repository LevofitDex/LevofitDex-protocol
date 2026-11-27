import { register } from '../config/register'
import type { TF } from './store'

export interface Candle {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

const MAP: Record<TF, { unit: 'minute' | 'hour' | 'day'; agg: number; step: number }> = {
  '1m': { unit: 'minute', agg: 1, step: 60 },
  '5m': { unit: 'minute', agg: 5, step: 300 },
  '15m': { unit: 'minute', agg: 15, step: 900 },
  '1h': { unit: 'hour', agg: 1, step: 3600 },
  '4h': { unit: 'hour', agg: 4, step: 14400 },
  '1d': { unit: 'day', agg: 1, step: 86400 },
}

export const stepOf = (tf: TF): number => MAP[tf].step

export class RateLimited extends Error {
  constructor() {
    super('rate limited')
  }
}

/** GeckoTerminal OHLCV. The API returns newest first and skips empty buckets. */
export async function fetchCandles(poolId: string, tf: TF, signal: AbortSignal, limit = 300): Promise<Candle[]> {
  const base = register.geckoBase.value
  if (!base) throw new Error('gecko base not stated')
  const m = MAP[tf]
  const url = `${base}/pools/${poolId}/ohlcv/${m.unit}?aggregate=${m.agg}&limit=${limit}&currency=usd`
  const res = await fetch(url, { signal, headers: { accept: 'application/json;version=20230302' } })
  if (res.status === 429) throw new RateLimited()
  if (!res.ok) throw new Error(`ohlcv ${res.status}`)
  const json = await res.json()
  const list: number[][] = json?.data?.attributes?.ohlcv_list ?? []
  const asc = [...list].sort((a, b) => a[0] - b[0])
  const out: Candle[] = []
  for (const [t, o, h, l, c, v] of asc) {
    if (out.length && out[out.length - 1].time === t) continue
    out.push({ time: t, open: o, high: h, low: l, close: c, volume: v })
  }
  return forwardFill(out, m.step)
}

/** Thin pools skip buckets with no trades: fill them flat at the previous close. */
export function forwardFill(c: Candle[], step: number): Candle[] {
  if (c.length < 2) return c
  const out: Candle[] = [c[0]]
  for (let i = 1; i < c.length; i++) {
    const prev = out[out.length - 1]
    let t = prev.time + step
    let guard = 0
    while (t < c[i].time && guard++ < 600) {
      out.push({ time: t, open: prev.close, high: prev.close, low: prev.close, close: prev.close, volume: 0 })
      t += step
    }
    out.push(c[i])
  }
  return out.slice(-900)
}

export interface Trade {
  id: string
  block: number | null
  kind: 'buy' | 'sell'
  usd: number | null
  price: number | null
  wallet: string
}

export async function fetchTrades(poolId: string, signal: AbortSignal): Promise<Trade[]> {
  const base = register.geckoBase.value
  if (!base) throw new Error('gecko base not stated')
  const res = await fetch(`${base}/pools/${poolId}/trades`, { signal, headers: { accept: 'application/json;version=20230302' } })
  if (res.status === 429) throw new RateLimited()
  if (!res.ok) throw new Error(`trades ${res.status}`)
  const json = await res.json()
  return (json.data ?? []).slice(0, 40).map((t: any) => {
    const a = t.attributes ?? {}
    const kind: 'buy' | 'sell' = a.kind === 'sell' ? 'sell' : 'buy'
    const price = Number(kind === 'buy' ? a.price_to_in_usd : a.price_from_in_usd)
    return {
      id: String(t.id),
      block: a.block_number != null ? Number(a.block_number) : null,
      kind,
      usd: a.volume_in_usd != null ? Number(a.volume_in_usd) : null,
      price: isFinite(price) ? price : null,
      wallet: String(a.tx_from_address ?? ''),
    }
  })
}

/** Spread of log returns over the latest candles, as a percent per candle. */
export function sigma(c: Candle[], n = 60): number | null {
  const s = c.slice(-n - 1)
  if (s.length < 8) return null
  const r: number[] = []
  for (let i = 1; i < s.length; i++) if (s[i - 1].close > 0 && s[i].close > 0) r.push(Math.log(s[i].close / s[i - 1].close))
  if (r.length < 6) return null
  const m = r.reduce((a, b) => a + b, 0) / r.length
  const v = r.reduce((a, b) => a + (b - m) ** 2, 0) / (r.length - 1)
  return Math.sqrt(v) * 100
}
