import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CaSlot from './CaSlot'
import Social from './Social'
import { CountUp } from './Motion'
import ConnectButton from '../wallet/ConnectButton'
import { fmtPrice } from '../lib/format'
import { useBoard } from '../lib/market'
import { register } from '../config/register'

export function Logo({ size = 28 }: { size?: number }) {
  return <img className="logo-mark" src="/brand/logo-128.png" alt="" width={size} height={size} />
}

const LINKS: [string, string][] = [
  ['/#how', 'Walkthrough'],
  ['/#elysium', 'Elysium'],
  ['/#token', 'Token'],
  ['/#roadmap', 'Roadmap'],
]

export default function Nav() {
  const [stuck, setStuck] = useState(false)
  const { active, dev } = useBoard()

  useEffect(() => {
    const on = () => setStuck(window.scrollY > 30)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <header className={`nav-wrap${stuck ? ' stuck' : ''}`}>
      <CaSlot />
      <nav className="nav" aria-label="Main">
        <Link className="brand" to="/" aria-label={`${register.name.value}, home`}>
          <Logo />
          <b>Levofit</b>
        </Link>
        <div className="links">
          {LINKS.map(([h, l]) => (
            <Link key={h} to={h} data-text={l}>
              <span>{l}</span>
            </Link>
          ))}
          <Link to="/docs" data-text="Docs">
            <span>Docs</span>
          </Link>
        </div>
        <span className="price-pill" title={dev ? 'Dev placeholder token until the contract address is published' : undefined}>
          <em>{active ? active.symbol : register.ticker.value}</em>
          <b>{active ? <CountUp value={active.price} format={fmtPrice} /> : '—'}</b>
        </span>
        <div className="nav-right">
          <Link className="btn btn-sm nav-cta" to="/terminal">
            Open terminal
            <span className="arr" aria-hidden="true">
              →
            </span>
          </Link>
          <Social />
          <ConnectButton size="md" />
        </div>
      </nav>
    </header>
  )
}
