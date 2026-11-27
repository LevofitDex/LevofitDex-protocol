import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAccount, useConnect, useSwitchChain } from 'wagmi'
import type { Connector } from 'wagmi'
import { elysium } from '../config/chain'

const addParams = {
  chainName: elysium.name,
  nativeCurrency: elysium.nativeCurrency,
  rpcUrls: [...elysium.rpcUrls.default.http],
  blockExplorerUrls: [elysium.blockExplorers.default.url],
}

function isRejection(e: unknown): boolean {
  const x = e as { code?: number; name?: string; message?: string } | undefined
  return (
    x?.code === 4001 ||
    x?.name === 'UserRejectedRequestError' ||
    /user (rejected|denied|closed)|rejected the request/i.test(x?.message ?? '')
  )
}

function friendly(e: unknown): string {
  const x = e as { code?: number; name?: string; message?: string } | undefined
  if (isRejection(e)) return 'Connection was cancelled in your wallet. Tap Connect Wallet to try again.'
  if (x?.code === -32002 || /already pending/i.test(x?.message ?? ''))
    return 'Your wallet already has a request open. Open the wallet window and approve or dismiss it.'
  if (x?.name === 'ProviderNotFoundError' || /provider not found/i.test(x?.message ?? ''))
    return 'No browser wallet was found. Install one, or pick Coinbase Wallet from the list.'
  if (x?.name === 'ChainNotConfiguredError' || x?.code === 4902)
    return 'Your wallet could not add the Elysium network. Add it manually with chain id 99901.'
  return 'Could not connect your wallet. Please try again, or switch to another wallet.'
}

/**
 * Sits inside the wagmi providers. It
 *  1. watches every connect attempt (ConnectKit and ours share the same mutation cache),
 *  2. retries once on a non-user failure, then shows a plain-language message,
 *  3. switches the wallet to Elysium (adding the chain if needed) whenever it connects elsewhere.
 */
export default function ConnectGuard() {
  const qc = useQueryClient()
  const { connect } = useConnect()
  const { status, chainId, isConnected } = useAccount()
  const { switchChain } = useSwitchChain()
  const [msg, setMsg] = useState<string | null>(null)
  const retried = useRef(false)
  const switched = useRef(false)

  useEffect(() => {
    const cache = qc.getMutationCache()
    return cache.subscribe((ev) => {
      const m = ev.mutation
      if (!m || m.options.mutationKey?.[0] !== 'connect') return
      if (ev.type !== 'updated') return
      const s = m.state
      if (s.status === 'pending') {
        setMsg(null)
        return
      }
      if (s.status === 'success') {
        retried.current = false
        return
      }
      if (s.status !== 'error') return
      const vars = s.variables as { connector?: Connector | (() => Connector) } | undefined
      if (!retried.current && !isRejection(s.error) && vars?.connector) {
        retried.current = true
        window.setTimeout(() => connect({ ...(vars as object), chainId: elysium.id } as never), 600)
        return
      }
      retried.current = false
      setMsg(friendly(s.error))
    })
  }, [qc, connect])

  // after connecting, move the wallet onto Elysium if it landed elsewhere
  useEffect(() => {
    if (!isConnected) {
      switched.current = false
      return
    }
    if (chainId !== elysium.id && !switched.current) {
      switched.current = true
      switchChain(
        { chainId: elysium.id, addEthereumChainParameter: addParams },
        { onError: (e) => !isRejection(e) && setMsg(friendly(e)) },
      )
    }
    if (chainId === elysium.id) switched.current = false
  }, [isConnected, chainId, status, switchChain])

  useEffect(() => {
    if (!msg) return
    const t = window.setTimeout(() => setMsg(null), 9000)
    return () => window.clearTimeout(t)
  }, [msg])

  if (!msg) return null
  return (
    <div className="toast" role="alert">
      <span>{msg}</span>
      <button type="button" onClick={() => setMsg(null)} aria-label="Dismiss">
        ×
      </button>
    </div>
  )
}
