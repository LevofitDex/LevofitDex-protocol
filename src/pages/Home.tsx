import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import HeroBg from '../components/HeroBg'
import ConnectPanel from '../components/ConnectPanel'
import ChartPanel from '../components/ChartPanel'
import ConnectButton from '../wallet/ConnectButton'
import { ExternalLinkConfirm } from '../components/TradeLink'
import { CountUp, reduced, useParallax, useReveal, useSpotlight } from '../components/Motion'
import { fmtNum, fmtPrice, fmtUsd } from '../lib/format'
import { useActivePrice } from '../lib/live'
import { useBoard } from '../lib/market'
import { chainStore, rpc } from '../lib/rpc'
import { buildTradeUrl } from '../lib/tradeUrl'
import { vtNavigate } from '../lib/vt'
import { caGate, register } from '../config/register'

const idx = (i: number) => ({ ['--i' as string]: i })

function Head({ n, cap, children }: { n: string; cap: string; children: ReactNode }) {
  return (
    <div className="sec-head" data-reveal>
      <span className="cap">
        {n} <i>{cap}</i>
      </span>
      <div>{children}</div>
    </div>
  )
}

/* ---------------- hero ---------------- */
function Hero() {
  const ref = useRef<HTMLElement>(null)
  const nav = useNavigate()
  useParallax(ref)
  return (
    <section className="hero" ref={ref} id="top">
      <div className="hero-bg" aria-hidden="true">
        <HeroBg />
        <i className="hero-grid" />
      </div>
      <div className="wrap hero-in">
        <div className="hero-copy">
          <span className="status-pill" style={idx(0)}>
            <i className="live-dot" />
            Live on {register.chain.value!.name}
          </span>
          <h1>
            <span className="mask"><span style={idx(0)}>Launch it.</span></span>
            <span className="mask mute"><span style={idx(1)}>Read the market.</span></span>
          </h1>
          <p className="hero-p">
            Levofit pairs a launchpad with a live terminal for Elysium. Spot fresh pools forming, follow candles as they print,
            and keep custody with yourself.
          </p>
          <Link
            className="btn btn-lg hero-btn"
            to="/terminal"
            onClick={(e) => {
              e.preventDefault()
              vtNavigate(nav, '/terminal')
            }}
          >
            Open terminal <span className="arr" aria-hidden="true">→</span>
          </Link>
        </div>
        <ConnectPanel placement="hero" />
      </div>
    </section>
  )
}

/* ---------------- live strip ---------------- */
function Strip() {
  const { active, dev } = useBoard()
  const price = useActivePrice()
  const chain = chainStore.use()
  const cells: [string, ReactNode][] = [
    [`${active?.symbol ?? register.ticker.value}${dev ? ' · dev' : ''} price`, active ? <CountUp value={price} format={fmtPrice} /> : '—'],
    ['24h turnover', active ? <CountUp value={active.volume24} format={fmtUsd} /> : '—'],
    ['Liquidity', active ? <CountUp value={active.liquidity} format={fmtUsd} /> : '—'],
    ['Chain height', chain.block != null ? <CountUp value={chain.block} format={(n) => fmtNum(n)} /> : '—'],
  ]
  return (
    <section className="strip" aria-label="Live numbers">
      {cells.map(([k, v], i) => (
        <div className="strip-cell" key={k}>
          <span className="cap">{k}</span>
          <b>{v}</b>
          {i === 0 && <i className="strip-live"><i className="live-dot" />Live</i>}
        </div>
      ))}
    </section>
  )
}

/* ---------------- chart preview ---------------- */
function Preview() {
  return (
    <section className="preview wrap" aria-label="Live chart">
      <div className="frame" data-reveal>
        <ChartPanel mode="preview" />
      </div>
    </section>
  )
}

/* ---------------- 01 how it works ---------------- */
function Lab() {
  const { active, own } = useBoard()
  const chain = chainStore.use()
  const [size, setSize] = useState(250)
  const [open, setOpen] = useState(false)
  const price = useActivePrice()
  const liq = active?.liquidity ?? null
  // constant-product illustration: one side of the pool holds about half the liquidity
  const reserve = liq != null ? liq / 2 : null
  const impact = reserve != null ? (size / (reserve + size)) * 100 : null
  const recv = price && reserve != null ? size / (price * (1 + size / reserve)) : null
  const y = impact != null ? Math.min(0.82, impact / 100) : 0
  const gate = caGate()
  const target = gate.mode === 'stated' ? buildTradeUrl(own.data?.poolId) : null

  return (
    <div className="lab">
      <div className="lab-viz" aria-hidden="true">
        <div className="viz-line viz-top"><span className="cap">Market price</span></div>
        <div className="viz-gap" style={{ transform: `scaleY(${y})` }} />
        <div className="viz-line viz-fill" style={{ transform: `translateY(${y * 280}px)` }}>
          <span className="cap">Your average fill</span>
        </div>
        <div className="viz-bracket" style={{ height: `${y * 280}px` }} />
        <div className="viz-pct" style={{ transform: `translateY(${Math.max(4, (y * 280) / 2 - 28)}px)` }}>
          {impact != null ? `${impact < 10 ? impact.toFixed(2) : impact.toFixed(1)}%` : '—'}
        </div>
      </div>
      <div className="lab-ctl">
        <span className="cap">Set a size</span>
        <div className="lab-big">
          <CountUp value={size} format={(n) => `$${fmtNum(n)}`} />
        </div>
        <input
          type="range"
          min={10}
          max={10000}
          step={10}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
          aria-label="Trade size in US dollars"
        />
        <dl className="kv">
          <div><dt>You pay</dt><dd>${fmtNum(size)}</dd></div>
          <div><dt>You receive (est.)</dt><dd>{recv != null ? `${fmtNum(recv, recv < 100 ? 2 : 0)} ${active?.symbol ?? ''}` : '—'}</dd></div>
          <div><dt>Price impact</dt><dd>{impact != null ? `${impact.toFixed(2)}%` : '—'}</dd></div>
          <div><dt>Network gas</dt><dd>{chain.gwei != null ? `${chain.gwei.toFixed(2)} gwei` : '—'}</dd></div>
        </dl>
        <p className="muted small">A rough sketch. Actual fills hinge on how depth is spread across price levels.</p>
        <button type="button" className="link-arrow" disabled={!target} title={target ? undefined : 'CA not published yet'} onClick={() => setOpen(true)}>
          Trade on DEX ↗
        </button>
        {open && target && <ExternalLinkConfirm url={target.url} host={target.host} label="The pool page" onClose={() => setOpen(false)} />}
      </div>
    </div>
  )
}

const ROWS: [string, string, string][] = [
  ['01', 'Read before you buy.', 'Candles, turnover and pool depth share one screen, which exposes what an order will cost before any click.'],
  ['02', 'Every pool in one view.', 'A board ranks Elysium pools by daily turnover. Choose a row and its candles load beside it.'],
  ['03', 'Keys stay with you.', 'Pages read open data plus balances. Signatures are never requested; deposits are never accepted.'],
]

function How() {
  return (
    <section className="sec" id="how">
      <div className="wrap">
        <Head n="01" cap="Walkthrough">
          <h2>Size up a trade. <em>See what it costs.</em></h2>
        </Head>
        <div data-reveal><Lab /></div>
        <ul className="rows">
          {ROWS.map(([n, h, p], i) => (
            <li className="row" key={n} data-reveal style={idx(i)}>
              <span className="cap">{n}</span>
              <h3>{h}</h3>
              <p>{p}</p>
              <span className="row-arr" aria-hidden="true">→</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------------- 02 elysium ---------------- */
function LiveBlocks() {
  const chain = chainStore.use()
  const [hover, setHover] = useState<number | null>(null)
  const cells = useMemo(() => {
    if (chain.block == null) return []
    return Array.from({ length: 200 }, (_, i) => chain.block! - 199 + i)
  }, [chain.block])
  return (
    <div className="gcell">
      <div className="cap-row"><span className="cap">Latest blocks</span><span className="cap">Point at a cell</span></div>
      <div className="bgrid" onMouseLeave={() => setHover(null)}>
        {cells.length === 0
          ? Array.from({ length: 200 }).map((_, i) => <i key={i} />)
          : cells.map((b, i) => (
              <i key={b} className={i >= 192 ? 'hot' : i >= 150 ? 'warm' : ''} onMouseEnter={() => setHover(b)} />
            ))}
      </div>
      <p className="mono bnum">{hover != null ? `Block ${fmtNum(hover)}` : chain.block != null ? `Block ${fmtNum(chain.block)}` : 'Listening for blocks'}</p>
    </div>
  )
}

function TxCheck() {
  const [hash, setHash] = useState('')
  const [state, setState] = useState<{ kind: 'idle' | 'busy' | 'ok' | 'fail' | 'none' | 'bad'; block?: number; gas?: number; msg?: string }>({ kind: 'idle' })
  const ex = register.chain.value!.explorer
  const check = async () => {
    const h = hash.trim()
    if (!/^0x[0-9a-fA-F]{64}$/.test(h)) {
      setState({ kind: 'bad' })
      return
    }
    setState({ kind: 'busy' })
    try {
      const r = await rpc<{ status: string; blockNumber: string; gasUsed: string } | null>('eth_getTransactionReceipt', [h])
      if (!r) setState({ kind: 'none' })
      else setState({ kind: r.status === '0x1' ? 'ok' : 'fail', block: parseInt(r.blockNumber, 16), gas: parseInt(r.gasUsed, 16) })
    } catch {
      setState({ kind: 'bad', msg: 'The node stayed silent. Retry shortly.' })
    }
  }
  const status =
    state.kind === 'ok' ? 'Success' : state.kind === 'fail' ? 'Failed' : state.kind === 'busy' ? 'Checking…' : state.kind === 'none' ? 'Not found' : state.kind === 'bad' ? 'Check input' : 'Idle'
  return (
    <div className="gcell">
      <div className="cap-row"><span className="cap">Transaction check</span><span className="cap">{status}</span></div>
      <label className="sr" htmlFor="txh">Transaction hash</label>
      <input id="txh" className="input mono" placeholder="Paste a 0x transaction hash" value={hash} onChange={(e) => setHash(e.target.value)} spellCheck={false} />
      <button type="button" className="btn btn-sm" onClick={check} disabled={state.kind === 'busy'}>Check it <span className="arr" aria-hidden="true">→</span></button>
      {state.msg && <p className="muted small">{state.msg}</p>}
      {(state.kind === 'ok' || state.kind === 'fail') && (
        <dl className="kv">
          <div><dt>Block</dt><dd>{fmtNum(state.block)}</dd></div>
          <div><dt>Gas used</dt><dd>{fmtNum(state.gas)}</dd></div>
          <div><dt>Explorer</dt><dd><a href={`${ex}/tx/${hash.trim()}`} target="_blank" rel="noopener noreferrer">Open ↗</a></dd></div>
        </dl>
      )}
      {state.kind === 'bad' && !state.msg && <p className="muted small">A transaction hash starts with 0x and has 64 hex characters.</p>}
    </div>
  )
}

function ChainTicker() {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    let raf = 0
    let off = 0
    let last = performance.now()
    let visible = true
    const still = reduced()
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf && !still) raf = requestAnimationFrame(draw)
    })
    io.observe(c)
    function draw(now: number) {
      raf = 0
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = c!.clientWidth
      const h = c!.clientHeight
      if (c!.width !== w * dpr) {
        c!.width = w * dpr
        c!.height = h * dpr
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx!.clearRect(0, 0, w, h)
      const rate = chainStore.get().rate ?? 1
      off = (off + ((now - last) / 1000) * rate * 30) % 30
      last = now
      const n = Math.ceil(w / 30) + 1
      const head = chainStore.get().block ?? 0
      for (let i = 0; i < n; i++) {
        const x = w - (i * 30 + off) - 30
        const age = i / n
        ctx!.fillStyle = i === 0 ? '#2a55fd' : `rgba(246,247,253,${0.1 + 0.55 * (1 - age)})`
        ctx!.fillRect(x, (h - 16) / 2, 16, 16)
      }
      ctx!.fillStyle = '#676868'
      ctx!.font = '11px "Geist Mono Variable", monospace'
      ctx!.fillText(`#${head}`, w - 80, h - 8)
      if (visible && !still && !document.hidden) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [])
  return <canvas ref={cv} className="ticker-cv" aria-label="Squares scroll in step with new blocks" role="img" />
}

function Elysium() {
  const chain = chainStore.use()
  const { trending, active } = useBoard()
  const stats: [string, ReactNode][] = [
    ['Head block', chain.block != null ? fmtNum(chain.block) : '—'],
    ['Block cadence, sampled', chain.rate != null ? `${chain.rate.toFixed(2)}/s` : '—'],
    ['Gas price', chain.gwei != null ? `${chain.gwei.toFixed(2)} gwei` : '—'],
    ['Chain id', String(register.chain.value!.id)],
    ['Pools tracked', trending.status === 'ok' ? String(trending.data.length) : '—'],
    ['Trades 24h', active && active.buys != null ? fmtNum((active.buys ?? 0) + (active.sells ?? 0)) : '—'],
  ]
  const facts: [string, string][] = [
    ['Native HYPE gas', 'Fees are charged with HYPE, the coin most pools quote against.'],
    ['Open pools', 'Pool state is readable directly over public RPC.'],
    ['Public endpoints', 'Three endpoints cover for one another, so a single outage leaves pages working.'],
    ['Explorer links', 'Each transaction opens in Elysium’s block explorer.'],
  ]
  return (
    <section className="sec" id="elysium">
      <div className="wrap">
        <Head n="02" cap="Elysium">
          <h2>A chain that keeps pace. <em>Built for fresh listings.</em></h2>
        </Head>
        <p className="lead" data-reveal>
          Elysium confirms fast and bills fees in HYPE. Every figure below comes from its open RPC, polled every few seconds.
        </p>
        <div className="gfx" data-reveal>
          <LiveBlocks />
          <TxCheck />
        </div>
        <div data-reveal><ChainTicker /></div>
        <div className="stats6" data-reveal>
          {stats.map(([k, v]) => (
            <div key={k}><span className="cap">{k}</span><b>{v}</b></div>
          ))}
        </div>
        <ul className="facts facts4">
          {facts.map(([h, p], i) => (
            <li key={h} data-reveal style={idx(i)}><h4>{h}</h4><p>{p}</p></li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------------- 03 token (placeholder numbers) ---------------- */
const ALLOC = ['Liquidity', 'Community', 'Treasury', 'Team', 'Ecosystem']

function Token() {
  const [sel, setSel] = useState(0)
  const touched = useRef(false)
  useEffect(() => {
    if (reduced()) return
    const t = window.setInterval(() => {
      if (!touched.current && !document.hidden) setSel((s) => (s + 1) % ALLOC.length)
    }, 2600)
    return () => window.clearInterval(t)
  }, [])
  const pick = (i: number) => {
    touched.current = true
    setSel(i)
  }
  return (
    <section className="sec" id="token">
      <div className="wrap">
        <Head n="03" cap="Supply">
          <h2>One token. <em>Numbers to follow.</em></h2>
        </Head>
        <p className="lead" data-reveal>Cells stay empty until final numbers are released.</p>
        <div className="gfx" data-reveal>
          <div className="gcell">
            <div className="cap-row"><span className="cap">Allocation</span><span className="cap">Placeholder</span></div>
            <ul className="alloc" role="listbox" aria-label="Allocation groups">
              {ALLOC.map((a, i) => (
                <li key={a}>
                  <button type="button" role="option" aria-selected={sel === i} className={sel === i ? 'on' : ''} onMouseEnter={() => pick(i)} onFocus={() => pick(i)} onClick={() => pick(i)}>
                    <span className="cap">{String(i + 1).padStart(2, '0')}</span>
                    {a}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="gcell">
            <div className="cap-row"><span className="cap">Share of supply</span><span className="cap">TBA</span></div>
            <div className="share"><b>—</b><span className="badge">{ALLOC[sel]}</span></div>
            <div className="meter" aria-hidden="true">{Array.from({ length: 50 }).map((_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}</div>
            <div className="vest" aria-hidden="true"><i /></div>
            <p className="muted small">Unlock schedule to be announced.</p>
          </div>
        </div>
        <ul className="facts facts3">
          {[['Total supply', 'TBA'], ['Fees and taxes', 'TBA'], ['Liquidity lock', 'TBA']].map(([h, p], i) => (
            <li key={h} data-reveal style={idx(i)}><h4>{h}</h4><p>{p}</p></li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------------- 04 roadmap (placeholder) ---------------- */
const PHASES: [string, string, string, string][] = [
  ['Phase 1', 'Terminal and token', 'LIVE', 'Board, candles and wallet link ship first.'],
  ['Phase 2', 'Market analytics', 'NEXT', 'Trade feeds, fresh-pool discovery and holder views.'],
  ['Phase 3', 'Launchpad v1', 'PLANNED', 'Create a token and list it without leaving the site.'],
  ['Phase 4', 'Ecosystem', 'PLANNED', 'Integrations and tooling around launching.'],
]

function Roadmap() {
  return (
    <section className="sec" id="roadmap">
      <div className="wrap">
        <Head n="04" cap="Roadmap">
          <h2>The path ahead. <em>Phase by phase.</em></h2>
        </Head>
        <div className="rmap">
          <div className="steps4">
            {PHASES.map(([c, h, chip, p], i) => (
              <article key={c} data-reveal style={idx(i)}>
                <span className="cap">{c}</span>
                <h3>{h}</h3>
                <code className="chip">{chip}</code>
                <p>{p}</p>
                <b className="mval">TBA</b>
              </article>
            ))}
          </div>
          <div className="plot" data-reveal>
            <svg viewBox="0 0 460 320" role="img" aria-label="Four milestones along a rising path">
              <path className="plot-path" d="M30 270 C 120 260, 150 190, 220 180 S 340 90, 430 50" />
              {[[30, 270], [150, 215], [290, 140], [430, 50]].map(([x, y], i) => (
                <rect key={i} className="plot-mk" x={x - 6} y={y - 6} width="12" height="12" style={idx(i)} />
              ))}
            </svg>
            <p className="muted small">Targets, not guarantees.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- CTA band + footer ---------------- */
function Cta() {
  return (
    <section className="cta">
      <div className="wrap cta-in" data-reveal>
        <h2>Wallet in hand, <em>read it all.</em></h2>
        <ConnectButton size="lg" />
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <p>Levofit is software for reading public markets. Tokens swing hard and can sink to zero. Nothing here recommends a purchase.</p>
        <nav aria-label="Legal">
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/risk">Risks</Link>
        </nav>
      </div>
    </footer>
  )
}

export default function Home() {
  useReveal()
  useSpotlight()
  return (
    <main id="main" className="page-in">
      <Hero />
      <Strip />
      <Preview />
      <How />
      <Elysium />
      <Token />
      <Roadmap />
      <Cta />
      <Footer />
    </main>
  )
}
