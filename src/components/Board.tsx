import { useRef, useState } from 'react'
import { CountUp } from './Motion'
import { copyText, fmtPct, fmtPrice, fmtUsd, shortHex } from '../lib/format'
import { chartStore } from '../lib/store'
import { useBoard } from '../lib/market'
import type { MarketRow } from '../lib/market'

export function Coin({ row, size = 28 }: { row: Pick<MarketRow, 'logo' | 'symbol'>; size?: number }) {
  const [bad, setBad] = useState(false)
  const letter = (row.symbol || '?').replace(/[^A-Za-z0-9]/g, '').charAt(0).toUpperCase() || '?'
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) }
  if (!row.logo || bad) {
    return (
      <span className="coin coin-letter" style={style} aria-hidden="true">
        {letter}
      </span>
    )
  }
  return (
    <img className="coin" style={style} src={row.logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} />
  )
}

export function CopyBtn({ value, label }: { value: string; label: string }) {
  const [ok, setOk] = useState(false)
  const t = useRef<number | undefined>(undefined)
  return (
    <button
      type="button"
      className={`copybtn${ok ? ' is-ok' : ''}`}
      aria-label={ok ? 'Copied' : `Copy ${label} address`}
      title={ok ? 'Copied' : `Copy ${shortHex(value)}`}
      onClick={async (e) => {
        e.stopPropagation()
        if (await copyText(value)) {
          setOk(true)
          window.clearTimeout(t.current)
          t.current = window.setTimeout(() => setOk(false), 1400)
        }
      }}
    >
      {ok ? (
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8" /></svg>
      ) : (
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <rect x="7" y="7" width="9" height="9" rx="1" />
          <path d="M13 7V5.2A1.7 1.7 0 0 0 11.3 3.5H5.2A1.7 1.7 0 0 0 3.5 5.2v6.1A1.7 1.7 0 0 0 5.2 13H7" />
        </svg>
      )}
    </button>
  )
}

export const chgClass = (n: number | null) => (n == null ? '' : n > 0 ? 'up' : n < 0 ? 'down' : '')
export const arrow = (n: number | null) => (n == null ? '' : n > 0 ? '▲ ' : n < 0 ? '▼ ' : '')

function Cells({ r }: { r: MarketRow }) {
  return (
    <>
      <div className="mk-num" role="cell" data-l="Price">
        <CountUp value={r.price} format={fmtPrice} />
      </div>
      <div className={`mk-num chg ${chgClass(r.change24)}`} role="cell" data-l="24h">
        {arrow(r.change24)}
        <CountUp value={r.change24} format={fmtPct} />
      </div>
      <div className="mk-num" role="cell" data-l="Volume">
        <CountUp value={r.volume24} format={fmtUsd} />
      </div>
      <div className="mk-num" role="cell" data-l="Liquidity">
        <CountUp value={r.liquidity} format={fmtUsd} />
      </div>
    </>
  )
}

function Row({ r, rank, tag, active, delay }: { r: MarketRow; rank: number; tag?: string; active: boolean; delay: number }) {
  const pick = () => chartStore.set({ poolId: r.poolId })
  return (
    <div
      className={`mk-row spot in-row${active ? ' is-active' : ''}${r.isOwn ? ' mk-own' : ''}`}
      style={{ ['--d' as string]: `${delay}ms` }}
      role="option"
      aria-selected={active}
      tabIndex={active ? 0 : -1}
      data-pool={r.poolId}
      onClick={pick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          pick()
        }
      }}
    >
      <div className="mk-coin" role="cell">
        <span className="mk-rank">{rank}</span>
        <Coin row={r} />
        <span>
          <b>{r.symbol}</b>
          <small>{r.name}</small>
        </span>
        {tag && <span className="badge">{tag}</span>}
        {active && <span className="live-tag"><i />Live</span>}
      </div>
      <Cells r={r} />
      <div className="mk-end" role="cell">
        {r.token ? <CopyBtn value={r.token} label={r.symbol} /> : <span className="copybtn is-off" aria-hidden="true" />}
      </div>
    </div>
  )
}

/** Row #1. Absent CA: brand logo and dots, not clickable. Stated: live data, pinned. */
function OwnRow() {
  const { own, caMode, active } = useBoard()
  if (caMode === 'stated' && own.data) {
    return <Row r={own.data} rank={1} tag="Pinned" active={active?.poolId === own.data.poolId} delay={0} />
  }
  const waiting = caMode === 'stated' && own.status === 'loading'
  return (
    <div className="mk-row mk-own mk-own-ph" role="presentation" aria-label="Levofit row, data not available yet">
      <div className="mk-coin" role="cell">
        <span className="mk-rank">1</span>
        <img className="coin" src="/brand/logo-128.png" alt="" width={28} height={28} />
        <span>
          <b>Levofit</b>
          <small>{caMode !== 'stated' ? 'Awaiting launch' : waiting ? 'Looking up pair' : 'No pair data'}</small>
        </span>
        <span className="badge">Pinned</span>
      </div>
      {['Price', '24h', 'Volume', 'Liquidity'].map((l) => (
        <div className="mk-num mk-dots" role="cell" data-l={l} key={l} aria-hidden="true">
          {caMode === 'stated' ? (waiting ? <i className="skel" /> : '-') : '· · · · ·'}
        </div>
      ))}
      <div className="mk-end" role="cell">
        <span className="copybtn is-off" aria-hidden="true" />
      </div>
    </div>
  )
}

export default function MarketBoard() {
  const { trending, rows, active, viewing, caMode } = useBoard()
  const first = caMode === 'stated' ? 2 : 2
  const list = useRef<HTMLDivElement>(null)

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>('[role=option]') ?? [])
    const i = items.findIndex((x) => x === document.activeElement)
    const next = items[Math.min(items.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))]
    if (next) {
      e.preventDefault()
      next.focus()
    }
  }

  return (
    <div className="mk-table" role="table" aria-label="Elysium market board">
      <div className="mk-row mk-th" role="row">
        <span role="columnheader">Token</span>
        <span role="columnheader">Price</span>
        <span role="columnheader">24h</span>
        <span role="columnheader">Volume</span>
        <span role="columnheader">Liquidity</span>
        <span role="columnheader" className="sr">Copy</span>
      </div>
      <div ref={list} role="listbox" aria-label="Pick a token to chart" onKeyDown={onKey}>
        <OwnRow />
        {trending.status === 'loading' &&
          Array.from({ length: 9 }).map((_, i) => (
            <div className="mk-row mk-skel" key={i} aria-hidden="true">
              <div className="mk-coin">
                <span className="mk-rank">{i + first}</span>
                <i className="skel skel-c" />
                <i className="skel" style={{ width: '5em' }} />
              </div>
              {Array.from({ length: 4 }).map((__, j) => (
                <div className="mk-num" key={j}><i className="skel" /></div>
              ))}
              <div className="mk-end" />
            </div>
          ))}
        {trending.status === 'error' && (
          <div className="mk-err" role="alert">
            <b>—</b> The price feed did not answer. Trying again with a longer pause each round.
          </div>
        )}
        {trending.status !== 'loading' &&
          rows.map((r, i) => <Row key={r.key} r={r} rank={i + first} active={active?.poolId === r.poolId} delay={i * 45} />)}
        {viewing && <Row key={`v-${viewing.key}`} r={viewing} rank={rows.length + first} tag="Viewing" active delay={0} />}
      </div>
      {trending.stale && (
        <p className="muted small mk-stale" role="status">Showing the last good snapshot while the feed reconnects.</p>
      )}
    </div>
  )
}
