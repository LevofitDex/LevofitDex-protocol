import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ColorType, CrosshairMode, createChart } from 'lightweight-charts'
import type { IChartApi, ISeriesApi, MouseEventParams, UTCTimestamp } from 'lightweight-charts'
import { CountUp } from './Motion'
import { fetchCandles, RateLimited, sigma, stepOf } from '../lib/gecko'
import type { Candle } from '../lib/gecko'
import { fmtPct, fmtPrice, fmtUsd, priceText } from '../lib/format'
import { chartStore, setTf, TFS } from '../lib/store'
import { liveStore, useActivePrice, volStore } from '../lib/live'
import { useBoard } from '../lib/market'

// Chart colours: gain and loss are fixed by the brief; the rest come from the brand grey ramp.
const UP = '#16a34a'
const DOWN = '#dc2626'
const UP_VOL = 'rgba(22, 163, 74, 0.35)'
const DOWN_VOL = 'rgba(220, 38, 38, 0.35)'
const TEXT = '#676868'
const GRID = '#161616'
const LINE = '#262727'
const CROSS = '#474747'

type Status = 'loading' | 'ok' | 'empty' | 'error'
interface Legend {
  o: number
  h: number
  l: number
  c: number
  v: number
}

const barsFor = (mode: 'preview' | 'full', tf: string) => {
  if (mode === 'full') return 140
  return Math.max(24, Math.round((6 * 3600) / stepOf(tf as never))) // about six hours of candles
}

export default function ChartPanel({ mode }: { mode: 'preview' | 'full' }) {
  const { active, dev } = useBoard()
  const { tf } = chartStore.use()
  const price = useActivePrice()
  const poolId = active?.poolId ?? null

  const host = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const data = useRef<Candle[]>([])
  const [status, setStatus] = useState<Status>('loading')
  const [delayed, setDelayed] = useState(false)
  const [legend, setLegend] = useState<Legend | null>(null)
  const [hint, setHint] = useState(false)
  const hintT = useRef<number | undefined>(undefined)

  const lastLegend = useCallback((): Legend | null => {
    const c = data.current[data.current.length - 1]
    return c ? { o: c.open, h: c.high, l: c.low, c: c.close, v: c.volume } : null
  }, [])

  /* ---- create the chart once ---- */
  useEffect(() => {
    const el = host.current
    if (!el) return
    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: TEXT,
        fontFamily: '"Geist Mono Variable", ui-monospace, Consolas, monospace',
        fontSize: 11,
      },
      grid: { vertLines: { color: GRID }, horzLines: { color: GRID } },
      rightPriceScale: { borderColor: LINE, scaleMargins: { top: 0.08, bottom: 0.22 } },
      // no clock or calendar text anywhere on the page, so the time axis stays hidden
      timeScale: { visible: false, rightOffset: 6, borderColor: LINE },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: CROSS, labelVisible: false },
        horzLine: { color: CROSS, labelBackgroundColor: LINE },
      },
      // wheel never scrolls or zooms by itself (Ctrl or Cmd zooms), vertical touch drags pass to the page
      handleScroll: { mouseWheel: false, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { mouseWheel: false, pinch: true, axisPressedMouseMove: { time: true, price: true } },
      localization: { priceFormatter: (p: number) => priceText(p) },
    })
    const candle = chart.addCandlestickSeries({
      upColor: UP,
      downColor: DOWN,
      borderVisible: false,
      wickUpColor: UP,
      wickDownColor: DOWN,
      priceFormat: { type: 'custom', minMove: 1e-12, formatter: (p: number) => priceText(p) },
      priceLineColor: TEXT,
    })
    const vol = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: 'vol',
      lastValueVisible: false,
      priceLineVisible: false,
    })
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.86, bottom: 0 } })
    chartRef.current = chart
    candleRef.current = candle
    volRef.current = vol

    const onMove = (p: MouseEventParams) => {
      const d = p.seriesData.get(candle) as { open: number; high: number; low: number; close: number } | undefined
      const v = p.seriesData.get(vol) as { value: number } | undefined
      if (p.time && d) setLegend({ o: d.open, h: d.high, l: d.low, c: d.close, v: v?.value ?? 0 })
      else setLegend(lastLegend())
    }
    chart.subscribeCrosshairMove(onMove)

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const ts = chart.timeScale()
        const r = ts.getVisibleLogicalRange()
        if (!r) return
        const k = e.deltaY > 0 ? 1.12 : 0.89
        ts.setVisibleLogicalRange({ from: r.to - (r.to - r.from) * k, to: r.to })
      } else {
        setHint(true)
        window.clearTimeout(hintT.current)
        hintT.current = window.setTimeout(() => setHint(false), 2600)
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      el.removeEventListener('wheel', onWheel)
      window.clearTimeout(hintT.current)
      chart.unsubscribeCrosshairMove(onMove)
      chart.remove()
      chartRef.current = candleRef.current = volRef.current = null
    }
  }, [lastLegend])

  const paint = useCallback((rows: Candle[], fit: boolean) => {
    const c = candleRef.current
    const v = volRef.current
    const ch = chartRef.current
    if (!c || !v || !ch) return
    c.setData(rows.map((r) => ({ time: r.time as UTCTimestamp, open: r.open, high: r.high, low: r.low, close: r.close })))
    v.setData(
      rows.map((r) => ({ time: r.time as UTCTimestamp, value: r.volume, color: r.close >= r.open ? UP_VOL : DOWN_VOL })),
    )
    if (fit && rows.length) {
      const n = rows.length
      ch.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - barsFor(mode, chartStore.get().tf)), to: n + 6 })
    }
  }, [mode])

  /* ---- load candles when the pool or timeframe changes (one request, 120 ms debounce) ---- */
  useEffect(() => {
    if (!poolId) return
    const ctrl = new AbortController()
    data.current = []
    setStatus('loading')
    setDelayed(false)
    setLegend(null)
    candleRef.current?.setData([])
    volRef.current?.setData([])
    const t = window.setTimeout(async () => {
      try {
        const rows = await fetchCandles(poolId, tf, ctrl.signal)
        if (ctrl.signal.aborted) return
        data.current = rows
        if (rows.length < 2) {
          setStatus('empty')
          return
        }
        paint(rows, true)
        volStore.set({ poolId, sigma: sigma(rows) })
        setLegend(lastLegend())
        setStatus('ok')
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return
        setStatus('error')
        setDelayed(e instanceof RateLimited)
      }
    }, 120)
    return () => {
      window.clearTimeout(t)
      ctrl.abort()
    }
  }, [poolId, tf, paint, lastLegend])

  /* ---- keep candles fresh: every 30s, paused while hidden, last bars merged in place ---- */
  useEffect(() => {
    if (!poolId || status !== 'ok') return
    let alive = true
    let fails = 0
    let timer: number | undefined
    const tick = async () => {
      if (!alive) return
      if (!document.hidden) {
        try {
          const fresh = await fetchCandles(poolId, tf, new AbortController().signal, 12)
          if (!alive) return
          fails = 0
          setDelayed(false)
          for (const r of fresh) {
            const last = data.current[data.current.length - 1]
            if (last && r.time < last.time) continue
            if (last && r.time === last.time) data.current[data.current.length - 1] = r
            else data.current.push(r)
            candleRef.current?.update({ time: r.time as UTCTimestamp, open: r.open, high: r.high, low: r.low, close: r.close })
            volRef.current?.update({ time: r.time as UTCTimestamp, value: r.volume, color: r.close >= r.open ? UP_VOL : DOWN_VOL })
          }
        } catch {
          fails += 1
          setDelayed(true)
        }
      }
      timer = window.setTimeout(tick, Math.min(120_000, 30_000 * 2 ** Math.min(fails, 2)))
    }
    timer = window.setTimeout(tick, 30_000)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [poolId, tf, status])

  /* ---- live price patches the forming candle ---- */
  useEffect(() => {
    const apply = () => {
      const s = liveStore.get()
      const last = data.current[data.current.length - 1]
      if (!last || s.poolId !== poolId || s.price == null) return
      last.close = s.price
      last.high = Math.max(last.high, s.price)
      last.low = Math.min(last.low, s.price)
      candleRef.current?.update({ time: last.time as UTCTimestamp, open: last.open, high: last.high, low: last.low, close: last.close })
      setLegend((l) => (l && data.current[data.current.length - 1] === last ? { ...l, c: last.close, h: last.high, l: last.low } : l))
    }
    return liveStore.subscribe(apply)
  }, [poolId])

  const pct = legend && legend.o ? ((legend.c - legend.o) / legend.o) * 100 : null
  const dir = pct == null ? '' : pct >= 0 ? 'up' : 'down'
  const label = active ? `${active.symbol} ${fmtPrice(price)}, ${fmtPct(active.change24)} over 24 hours` : 'Chart'

  return (
    <div className={`chartpanel chartpanel-${mode}`} style={{ viewTransitionName: 'chart' } as React.CSSProperties}>
      <div className="chart-bar">
        {mode === 'preview' && active && (
          <div className="chart-id">
            <b>{active.symbol}</b>
            <span className="badge">{dev ? 'Dev placeholder' : 'DEX'}</span>
            <span className="chart-px">
              <CountUp value={price} format={fmtPrice} />
            </span>
            <span className={`chg ${active.change24 != null ? (active.change24 >= 0 ? 'up' : 'down') : ''}`}>
              {active.change24 != null && (active.change24 >= 0 ? '▲ ' : '▼ ')}
              {fmtPct(active.change24)}
            </span>
          </div>
        )}
        <div className="tfs" role="tablist" aria-label="Timeframe">
          {TFS.map((t) => (
            <button key={t} role="tab" type="button" aria-selected={tf === t} className={tf === t ? 'on' : ''} onClick={() => setTf(t)}>
              {t}
            </button>
          ))}
        </div>
        <div className="ohlc" aria-hidden="true">
          {legend && (
            <>
              <span><i>O</i>{priceText(legend.o)}</span>
              <span><i>H</i>{priceText(legend.h)}</span>
              <span><i>L</i>{priceText(legend.l)}</span>
              <span><i>C</i>{priceText(legend.c)}</span>
              <span className={`chg ${dir}`}>{fmtPct(pct)}</span>
              <span><i>V</i>{fmtUsd(legend.v)}</span>
            </>
          )}
        </div>
        <span className={`feed${status === 'ok' && !delayed ? '' : ' is-off'}`} title={delayed ? 'Data delayed' : 'Live'}>
          <i className="live-dot" />
          {delayed ? 'Delayed' : status === 'ok' ? 'Live' : status === 'loading' ? 'Loading' : '—'}
        </span>
        <button type="button" className="tfs-latest" onClick={() => chartRef.current?.timeScale().scrollToRealTime()} aria-label="Scroll to latest candle">
          Latest ⇥
        </button>
        {mode === 'preview' && (
          <Link className="link-arrow" to="/terminal">
            Open terminal <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <div className="chart-stage" role="img" aria-label={label}>
        <div ref={host} className="chart-host" />
        {status === 'loading' && <div className="chart-skel" aria-hidden="true"><i /><i /><i /></div>}
        {status === 'empty' && <div className="chart-msg">Not enough trades yet to draw candles.</div>}
        {status === 'error' && (
          <div className="chart-msg" role="alert">
            {delayed ? 'Data delayed · retrying' : '— Candles are currently unavailable.'}
          </div>
        )}
        {hint && <div className="chart-hint">Ctrl + scroll to zoom</div>}
      </div>
    </div>
  )
}
