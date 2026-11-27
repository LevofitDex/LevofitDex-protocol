import { lazy, Suspense, useEffect, useState } from 'react'
import { useAccount } from 'wagmi'
import { CONNECTOR_KEY } from '../config/wagmi'
import { isWalletHostRequested, onWalletHostRequested } from './walletBus'

const WalletHost = lazy(() => import('./WalletHost'))

function hadConnector(): boolean {
  try {
    return !!window.localStorage.getItem(CONNECTOR_KEY)
  } catch {
    return false
  }
}

/** Mounts the wallet UI on first connect click, on reconnect, or once the browser is idle. */
export default function LazyWalletHost() {
  const [mounted, setMounted] = useState(isWalletHostRequested())
  const { status } = useAccount()

  useEffect(() => onWalletHostRequested(() => setMounted(true)), [])

  useEffect(() => {
    if (status === 'connected' || status === 'reconnecting' || hadConnector()) setMounted(true)
  }, [status])

  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setMounted(true), { timeout: 4000 })
      return () => w.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(() => setMounted(true), 2500)
    return () => window.clearTimeout(t)
  }, [])

  if (!mounted) return null
  return (
    <Suspense fallback={null}>
      <WalletHost />
    </Suspense>
  )
}
