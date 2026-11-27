import { Link } from 'react-router-dom'
import { erc20Abi, formatUnits } from 'viem'
import type { Address } from 'viem'
import { useAccount, useBalance, useReadContracts } from 'wagmi'
import ConnectButton, { shortAddr } from '../wallet/ConnectButton'
import { CountUp } from './Motion'
import { caGate, register } from '../config/register'
import { elysium } from '../config/chain'
import { fmtNum, fmtUsd } from '../lib/format'
import { useBoard } from '../lib/market'

const STEPS = [
  'Your signer reveals its public address.',
  'Accept the Elysium prompt if one appears.',
  'Balances load; pools open on demand.',
]

/** "Your holding": balance and USD value only. No profit or loss. */
function Holding() {
  const { address } = useAccount()
  const gate = caGate()
  const { own } = useBoard()
  const ticker = register.ticker.value ?? 'LEVO'
  const ca = gate.mode === 'stated' ? (gate.address as Address) : undefined
  const { data, isLoading } = useReadContracts({
    contracts: ca && address
      ? [
          { address: ca, abi: erc20Abi, functionName: 'balanceOf', args: [address], chainId: elysium.id },
          { address: ca, abi: erc20Abi, functionName: 'decimals', chainId: elysium.id },
        ]
      : [],
    query: { enabled: !!ca && !!address, refetchInterval: 15_000 },
  })
  const raw = data?.[0]?.result as bigint | undefined
  const dec = data?.[1]?.result as number | undefined
  const bal = raw != null && dec != null ? Number(formatUnits(raw, dec)) : null
  const usd = bal != null && own.data?.price != null ? bal * own.data.price : null

  return (
    <div className="holding">
      <div className="cap-row">
        <span className="cap">Your holding</span>
        <span className="cap">{ticker}</span>
      </div>
      {!ca ? (
        <p className="muted small">Your {ticker} holding shows here once the CA is published.</p>
      ) : isLoading || bal == null ? (
        <p className="big-num">
          <i className="skel" />
        </p>
      ) : bal === 0 ? (
        <p className="muted small">You don’t hold {ticker} yet.</p>
      ) : (
        <>
          <p className="big-num">
            <CountUp value={bal} format={(n) => fmtNum(n, 2)} />
            <small>{ticker}</small>
          </p>
          <p className="muted small">
            Valued near <b>{fmtUsd(usd)}</b> at spot
          </p>
        </>
      )}
    </div>
  )
}

/** One component, two placements: hero and terminal. State is global (wagmi), so both stay in sync. */
export default function ConnectPanel({ placement }: { placement: 'hero' | 'terminal' }) {
  const { address, isConnected, chainId, status } = useAccount()
  const { data: bal } = useBalance({ address, chainId: elysium.id, query: { enabled: !!address && chainId === elysium.id } })
  const right = isConnected && chainId === elysium.id
  const wrong = isConnected && chainId !== elysium.id
  const view = right ? 'on' : wrong ? 'wrong' : status === 'connecting' || status === 'reconnecting' ? 'wait' : 'off'

  return (
    <section className={`cpanel cpanel-${placement} spot`} aria-label="Wallet">
      <div className="cap-row cpanel-head">
        <span className="cap">{right ? 'Connected' : 'Connect'}</span>
        <span className="cap">Mainnet</span>
      </div>
      <div className="cpanel-body swap" key={view}>
        {view === 'on' ? (
          <>
            <h3>
              <i className="status-sq" aria-hidden="true" />
              {shortAddr(address)}
            </h3>
            <dl className="kv">
              <div>
                <dt>Network</dt>
                <dd>{elysium.name}</dd>
              </div>
              <div>
                <dt>{elysium.nativeCurrency.symbol} balance</dt>
                <dd>{bal ? fmtNum(Number(bal.formatted), 4) : '—'}</dd>
              </div>
            </dl>
            <Holding />
            <div className="cpanel-actions">
              <ConnectButton size="lg" block />
              {placement === 'hero' && (
                <Link className="btn btn-ghost btn-block" to="/terminal">
                  Open terminal <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          </>
        ) : (
          <>
            <h3>{view === 'wrong' ? 'Wrong network.' : 'Start by linking.'}</h3>
            <p className="muted">
              {view === 'wrong'
                ? 'This signer sits on a different network. Balances need the Elysium network.'
                : 'No signature, ever. Balances are read, that is all.'}
            </p>
            <ConnectButton size="lg" block />
            {view === 'off' && (
              <ol className="steps">
                {STEPS.map((s, i) => (
                  <li key={s} style={{ ['--i' as string]: i }}>
                    <span className="cap">{String(i + 1).padStart(2, '0')}</span>
                    {s}
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </div>
    </section>
  )
}
