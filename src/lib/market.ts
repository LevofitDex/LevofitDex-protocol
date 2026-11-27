import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { caGate, register } from '../config/register'
import { chartStore } from './store'

export interface MarketRow {
  key: string
  poolId: string
  symbol: string
  name: string
  token: string | null
  logo: string | null
  price: number | null
  change24: number | null
  volume24: number | null
  liquidity: number | null
  fdv: number | null
  buys: number | null
  sells: number | null
  dex: string | null
  isOwn?: boolean
}

export type FeedStatus = 'loading' | 'ok' | 'error'
export interface Feed<T> {
  data: T
  status: FeedStatus
  /** a refresh failed but older data is still shown */
  stale: boolean
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' || typeof v === 'number' ? Number(v) : NaN
  return isFinite(n) ? n : null
}
const goodLogo = (u: unknown): string | null =>
  typeof u === 'string' && /^https?:\/\//.test(u) && !/missing/i.test(u) ? u : null

/* ---------- trending pools (market-source record only) ---------- */
async function fetchTrending(signal: AbortSignal): Promise<MarketRow[]> {
  const url = register.marketSource.value
  if (register.marketSource.state !== 'stated' || !url) throw new Error('market source not stated')
  const res = await fetch(url, { signal, headers: { accept: 'application/json;version=20230302' } })
  if (!res.ok) throw new Error(`market ${res.status}`)
  const json = await res.json()
  const tokens = new Map<string, { address?: string; symbol?: string; name?: string; image_url?: string }>()
  for (const inc of json.included ?? []) if (inc.type === 'token') tokens.set(inc.id, inc.attributes ?? {})
  const rows: MarketRow[] = (json.data ?? []).map((p: any) => {
    const a = p.attributes ?? {}
    const t = tokens.get(p.relationships?.base_token?.data?.id) ?? {}
    const pair = String(a.name ?? '').split('/')[0].trim()
    return {
      key: String(a.address ?? p.id),
      poolId: String(a.address ?? ''),
      symbol: t.symbol || pair || '—',
      name: t.name || pair || '—',
      token: t.address ?? null,
      logo: goodLogo(t.image_url),
      price: num(a.base_token_price_usd),
      change24: num(a.price_change_percentage?.h24),
      volume24: num(a.volume_usd?.h24),
      liquidity: num(a.reserve_in_usd),
      fdv: num(a.fdv_usd),
      buys: num(a.transactions?.h24?.buys),
      sells: num(a.transactions?.h24?.sells),
      dex: p.relationships?.dex?.data?.id ?? null,
    }
  })
  return rows.filter((r) => r.poolId).sort((x, y) => (y.volume24 ?? -1) - (x.volume24 ?? -1))
}

/* ---------- own token (only when the ca record is stated) ---------- */
async function fetchOwn(address: string, signal: AbortSignal): Promise<MarketRow | null> {
  const base = register.ownTokenSource.value
  if (!base) return null
  const res = await fetch(`${base}${address}`, { signal })
  if (!res.ok) throw new Error(`own ${res.status}`)
  const json = await res.json()
  const pairs: any[] = Array.isArray(json) ? json : Array.isArray(json?.pairs) ? json.pairs : []
  if (!pairs.length) return null
  pairs.sort((a, b) => (b?.volume?.h24 ?? 0) - (a?.volume?.h24 ?? 0))
  const p = pairs[0]
  const want = address.toLowerCase()
  const side = String(p.baseToken?.address ?? '').toLowerCase() === want ? p.baseToken : p.quoteToken
  return {
    key: `own-${want}`,
    poolId: String(p.pairAddress ?? ''),
    symbol: side?.symbol ?? register.ticker.value ?? 'LEVO',
    name: side?.name ?? 'Levofit',
    token: address,
    logo: '/brand/logo-128.png',
    price: num(p.priceUsd),
    change24: num(p.priceChange?.h24),
    volume24: num(p.volume?.h24),
    liquidity: num(p.liquidity?.usd),
    fdv: num(p.fdv ?? p.marketCap),
    buys: num(p.txns?.h24?.buys),
    sells: num(p.txns?.h24?.sells),
    dex: p.dexId ?? null,
    isOwn: true,
  }
}

/* ---------- polling: paused while hidden, immediate on visible, exponential backoff ---------- */
export function usePoll<T>(load: (s: AbortSignal) => Promise<T>, initial: T, enabled: boolean, every = 60_000): Feed<T> {
  const [feed, setFeed] = useState<Feed<T>>({ data: initial, status: 'loading', stale: false })
  const loadRef = useRef(load)
  loadRef.current = load

  useEffect(() => {
    if (!enabled) return
    let alive = true
    let timer: number | undefined
    let fails = 0
    let ctrl: AbortController | null = null
    let have = false

    const schedule = (ms: number) => {
      window.clearTimeout(timer)
      timer = window.setTimeout(run, ms * (0.9 + Math.random() * 0.2))
    }
    const run = async () => {
      if (!alive || document.hidden) return
      ctrl?.abort()
      ctrl = new AbortController()
      try {
        const data = await loadRef.current(ctrl.signal)
        if (!alive) return
        fails = 0
        have = true
        setFeed({ data, status: 'ok', stale: false })
        schedule(every)
      } catch (e) {
        if (!alive || (e as Error)?.name === 'AbortError') return
        fails += 1
        setFeed((f) => (have ? { ...f, stale: true } : { ...f, status: 'error' }))
        schedule(Math.min(60_000, 2_000 * 2 ** (fails - 1)))
      }
    }
    const onVis = () => {
      if (!document.hidden) {
        window.clearTimeout(timer)
        void run()
      }
    }
    document.addEventListener('visibilitychange', onVis)
    void run()
    return () => {
      alive = false
      window.clearTimeout(timer)
      ctrl?.abort()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [enabled, every])

  return feed
}

/* ---------- board context: one set of pollers for the whole app ---------- */
export interface Board {
  own: Feed<MarketRow | null>
  trending: Feed<MarketRow[]>
  /** rows 2 to 10: top ten trending by 24h volume, own token removed */
  rows: MarketRow[]
  caMode: 'stated' | 'absent'
  /** the row driving chart, stats and top bar */
  active: MarketRow | null
  /** true while the active row is the labelled dev placeholder (no own token yet) */
  dev: boolean
  /** active row that dropped out of the refreshed list but stays loaded */
  viewing: MarketRow | null
}

const Ctx = createContext<Board | null>(null)

export function BoardProvider({ children }: { children: ReactNode }) {
  const gate = caGate()
  const trending = usePoll<MarketRow[]>(fetchTrending, [], true)
  const own = usePoll<MarketRow | null>(
    (s) => (gate.mode === 'stated' ? fetchOwn(gate.address, s) : Promise.resolve(null)),
    null,
    gate.mode === 'stated',
    10_000,
  )
  const chart = chartStore.use()
  const known = useRef(new Map<string, MarketRow>())

  const ownAddr = gate.mode === 'stated' ? gate.address.toLowerCase() : null
  const rows = useMemo(
    () => trending.data.slice(0, 10).filter((r) => !ownAddr || (r.token ?? '').toLowerCase() !== ownAddr),
    [trending.data, ownAddr],
  )

  for (const r of rows) known.current.set(r.poolId, r)
  if (own.data) known.current.set(own.data.poolId, own.data)

  const value = useMemo<Board>(() => {
    const sel = chart.poolId ? known.current.get(chart.poolId) ?? null : null
    const def = own.data ?? rows[0] ?? null
    const active = sel ?? def
    const dev = !sel && !own.data && !!rows[0]
    const inList = !!active && (active.poolId === own.data?.poolId || rows.some((r) => r.poolId === active.poolId))
    return { own, trending, rows, caMode: gate.mode, active, dev, viewing: active && !inList ? active : null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [own, trending, rows, chart.poolId, gate.mode])

  return createElement(Ctx.Provider, { value }, children)
}

export function useBoard(): Board {
  const b = useContext(Ctx)
  if (!b) throw new Error('BoardProvider missing')
  return b
}
