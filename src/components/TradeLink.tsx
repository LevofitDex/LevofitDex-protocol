import { useEffect, useRef, useState } from 'react'
import { caGate, register } from '../config/register'
import { buildTradeUrl } from '../lib/tradeUrl'
import { shortHex } from '../lib/format'
import { useBoard } from '../lib/market'

/** Interstitial: shows what will open and on which host before leaving the site. */
export function ExternalLinkConfirm({
  url,
  host,
  label,
  onClose,
}: {
  url: string
  host: string
  label: string
  onClose: () => void
}) {
  const go = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    go.current?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="modal-scrim" role="presentation" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="xl-t" onClick={(e) => e.stopPropagation()}>
        <span className="cap">Leaving Levofit</span>
        <h3 id="xl-t">Open {host}?</h3>
        <p className="muted">
          {label} opens in a new tab on <b>{host}</b>. Levofit takes no deposits and puts no personal data in that link.
        </p>
        <code className="chip">{url}</code>
        <div className="modal-actions">
          <button
            ref={go}
            type="button"
            className="btn"
            onClick={() => {
              window.open(url, '_blank', 'noopener,noreferrer')
              onClose()
            }}
          >
            Continue ↗
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

/** "Buy LEVO on DEX" deep link. Disabled until the contract address exists. */
export default function TradeLinkCard() {
  const gate = caGate()
  const { own } = useBoard()
  const [open, setOpen] = useState(false)
  const target = gate.mode === 'stated' ? buildTradeUrl(own.data?.poolId) : null
  const ticker = register.ticker.value ?? 'LEVO'
  const disabled = !target
  const why =
    gate.mode === 'absent'
      ? 'CA not published yet'
      : own.status === 'loading'
        ? 'Looking up the pool'
        : 'No pool exists for that token yet'

  return (
    <div className="trade-card">
      <div className="cap-row">
        <span className="cap">Trade</span>
        <span className="cap">{target ? target.host : 'DEX'}</span>
      </div>
      <button
        type="button"
        className="btn btn-block"
        disabled={disabled}
        title={disabled ? why : undefined}
        aria-describedby="trade-note"
        onClick={() => setOpen(true)}
      >
        Buy {ticker} on DEX ↗
      </button>
      <p id="trade-note" className="muted small">
        {disabled
          ? `${why}. The button turns on as soon as ${ticker} has a pool.`
          : `Opens the pool page in a new tab${own.data?.poolId ? ` (${shortHex(own.data.poolId)})` : ''}. No swap happens inside Levofit.`}
      </p>
      {open && target && (
        <ExternalLinkConfirm url={target.url} host={target.host} label={`The ${ticker} pool page`} onClose={() => setOpen(false)} />
      )}
    </div>
  )
}
