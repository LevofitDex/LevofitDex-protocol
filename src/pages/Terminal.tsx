import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAccount, useBalance } from 'wagmi'
import CaSlot from '../components/CaSlot'
import ChartPanel from '../components/ChartPanel'
import ConnectPanel from '../components/ConnectPanel'
import Social from '../components/Social'
import TradeLinkCard from '../components/TradeLink'
import MarketBoard, { Coin, CopyBtn } from '../components/Board'
import { Logo } from '../components/Nav'
import { CountUp } from '../components/Motion'
import ConnectButton, { shortAddr } from '../wallet/ConnectButton'
import { fetchTrades, RateLimited } from '../lib/gecko'
import type { Trade } from '../lib/gecko'
import { fmtNum, fmtPct, fmtPrice, fmtUsd, shortHex } from '../lib/format'
import { useActivePrice, volStore } from '../lib/live'
import { useBoard, usePoll } from '../lib/market'
import { chartStore, TFS } from '../lib/store'
import type { TF } from '../lib/store'
import { elysium } from '../config/chain'
import { register } from '../config/register'

/* ---- market selector: same data as the board, as a menu ---- */
function MarketSelect() {
  const { active, dev, own, rows } = useBoard()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', off)
    window.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', off)
      window.removeEventListener('keydown', esc)
    }
  }, [open])
  const list = [...(own.data ? [own.data] : []), ...rows]
  return (
    <div className="msel" ref={box}>
      <button type="button" className="msel-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {active ? <Coin row={active} size={22} /> : null}
        <b>{active?.symbol ?? '—'}</b>
        <span className="badge">{dev ? 'Dev' : 'DEX'}</span>
        <svg className="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.5l4 4 4-4" /></svg>
      </button>
      <ul className={`msel-menu${open ? ' open' : ''}`} role="listbox" aria-label="Markets">
        {list.map((r) => (
          <li key={r.key} role="option" aria-selected={active?.poolId === r.poolId}>
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                chartStore.set({ poolId: r.poolId })
                setOpen(false)
              }}
            >
              <span>{r.symbol}</span>
              <span className="mono">{fmtPrice(r.price)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function StatCells() {
  const { active } = useBoard()
  const price = useActivePrice()
  const vol = volStore.use()
  const sig = active && vol.poolId === active.poolId ? vol.sigma : null
  const cells: [string, React.ReactNode, string?][] = [
    ['24h', fmtPct(active?.change24 ?? null), active?.change24 == null ? '' : active.change24 >= 0 ? 'up' : 'down'],
    ['24h turnover', fmtUsd(active?.volume24 ?? null)],
    ['Liquidity', fmtUsd(active?.liquidity ?? null)],
    ['FDV', fmtUsd(active?.fdv ?? null)],
    ['Txns 24h', active && active.buys != null ? `${fmtNum(active.buys)} / ${fmtNum(active.sells)}` : '—'],
    ['Volatility', sig != null ? `${sig.toFixed(2)}%` : '—'],
  ]
  return (
    <div className="tstats">
      <div className="tcell tprice"><b><CountUp value={price} format={fmtPrice} /></b></div>
      {cells.map(([k, v, c]) => (
        <div className="tcell" key={k}>
          <span className="cap">{k}</span>
          <b className={c ? `chg ${c}` : ''}>{v}</b>
        </div>
      ))}
    </div>
  )
}

/* ---- bottom tabs ---- */
function TradesTab({ poolId }: { poolId: string | null }) {
  const feed = usePoll<Trade[]>((s) => (poolId ? fetchTrades(poolId, s) : Promise.resolve([])), [], !!poolId, 20_000)
  if (feed.status === 'loading') return <div className="tab-empty muted">Loading trades…</div>
  if (feed.status === 'error') return <div className="tab-empty muted">— Trade feed currently offline.</div>
  if (!feed.data.length) return <div className="tab-empty muted">Nothing traded here lately.</div>
  return (
    <div className="trades" role="table" aria-label="Recent trades">
      <div className="tr th" role="row"><span>Block</span><span>Side</span><span>Price</span><span>Value</span><span>Wallet</span></div>
      {feed.data.map((t) => (
        <div className="tr in-row" role="row" key={t.id}>
          <span className="mono">{t.block != null ? fmtNum(t.block) : '—'}</span>
          <span className={`side ${t.kind}`}>{t.kind === 'buy' ? '▲ Buy' : '▼ Sell'}</span>
          <span className="mono">{fmtPrice(t.price)}</span>
          <span className="mono">{fmtUsd(t.usd)}</span>
          <span className="mono">{t.wallet ? shortHex(t.wallet) : '—'}</span>
        </div>
      ))}
    </div>
  )
}

function AccountTab() {
  const { address, isConnected, chainId } = useAccount()
  const { data: bal } = useBalance({ address, chainId: elysium.id, query: { enabled: !!address } })
  const rows: [string, string][] = [
    ['Status', isConnected ? 'Connected' : 'Disconnected'],
    ['Address', address ? shortAddr(address) : '—'],
    ['Network', isConnected ? (chainId === elysium.id ? elysium.name : 'Other network') : '—'],
    [`${elysium.nativeCurrency.symbol} balance`, bal ? fmtNum(Number(bal.formatted), 4) : '—'],
    ['Signing', 'Never requested'],
  ]
  return (
    <dl className="kv kv3">
      {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      {!isConnected && <div className="kv-hint"><ConnectButton size="md" /></div>}
    </dl>
  )
}

function InfoTab() {
  const { active } = useBoard()
  const ex = register.chain.value!.explorer
  if (!active) return <div className="tab-empty muted">Choose a token for its pool facts.</div>
  const rows: [string, React.ReactNode][] = [
    ['Pool', <span className="mono" key="p">{shortHex(active.poolId)} <CopyBtn value={active.poolId} label="pool" /></span>],
    ['Token', active.token ? <span className="mono" key="t">{shortHex(active.token)} <CopyBtn value={active.token} label={active.symbol} /></span> : '—'],
    ['DEX', active.dex ?? '—'],
    ['Liquidity', fmtUsd(active.liquidity)],
    ['FDV', fmtUsd(active.fdv)],
    ['Explorer', active.token ? <a key="e" href={`${ex}/address/${active.token}`} target="_blank" rel="noopener noreferrer">Open ↗</a> : '—'],
  ]
  return <dl className="kv kv3">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}

const TABS = ['Markets', 'Trades', 'Account', 'Info'] as const

export default function Terminal() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Markets')
  const { active } = useBoard()
  const chart = chartStore.use()
  const [params, setParams] = useSearchParams()
  const booted = useRef(false)

  // URL -> store once, then store -> URL
  useEffect(() => {
    if (booted.current) return
    booted.current = true
    const p = params.get('pool')
    const tf = params.get('tf') as TF | null
    chartStore.set({ ...(p && /^[0-9a-zA-Z]{20,80}$/.test(p.replace(/^0x/, '')) ? { poolId: p } : {}), ...(tf && TFS.includes(tf) ? { tf } : {}) })
  }, [params])
  useEffect(() => {
    if (!booted.current || !active) return
    const next = new URLSearchParams(window.location.search)
    next.set('pool', active.poolId)
    next.set('tf', chart.tf)
    if (next.toString() !== window.location.search.replace(/^\?/, '')) setParams(next, { replace: true })
  }, [active, chart.tf, setParams])

  useEffect(() => {
    document.title = active?.price ? `${fmtPrice(active.price)} ${active.symbol} · Levofit` : 'Terminal · Levofit'
    return () => {
      document.title = 'Levofit'
    }
  }, [active])

  return (
    <div className="term">
      <CaSlot />
      <header className="tbar">
        <Link className="brand" to="/" aria-label="Levofit, home">
          <Logo size={24} />
          <b>Levofit</b>
        </Link>
        <nav className="tviews" aria-label="Views">
          <span className="on" aria-current="page">Trade</span>
          <Link to="/docs">Docs</Link>
        </nav>
        <MarketSelect />
        <StatCells />
        <div className="tright">
          <Social />
          <ConnectButton size="md" />
        </div>
      </header>
      <main className="tmain page-in">
        <section className="tchart" aria-label="Chart"><ChartPanel mode="full" /></section>
        <aside className="tside" aria-label="Wallet and trade">
          <ConnectPanel placement="terminal" />
          <TradeLinkCard />
        </aside>
        <section className="ttabs" aria-label="Market data">
          <div className="ttabbar" role="tablist" aria-label="Panels">
            {TABS.map((t) => (
              <button key={t} role="tab" type="button" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <div className="ttabbody" role="tabpanel">
            {tab === 'Markets' && <MarketBoard />}
            {tab === 'Trades' && <TradesTab poolId={active?.poolId ?? null} />}
            {tab === 'Account' && <AccountTab />}
            {tab === 'Info' && <InfoTab />}
          </div>
        </section>
      </main>
    </div>
  )
}

// RateLimited is re-exported for tests that mock the feed
export { RateLimited }
