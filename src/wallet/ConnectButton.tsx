import { useAccount, useSwitchChain } from 'wagmi'
import { elysium } from '../config/chain'
import { openWalletModal, preloadWalletHost } from './walletBus'

export function shortAddr(a?: string): string {
  return a ? `${a.slice(0, 6)}…${a.slice(-4)}` : ''
}

export default function ConnectButton({ size = 'md', block = false }: { size?: 'md' | 'lg'; block?: boolean }) {
  const { address, isConnected, chainId, status } = useAccount()
  const { switchChain, isPending } = useSwitchChain()
  const cls = `cbtn cbtn-${size}${block ? ' cbtn-block' : ''}`
  const warm = { onMouseEnter: preloadWalletHost, onFocus: preloadWalletHost }

  if (!isConnected) {
    if (status === 'connecting') {
      return (
        <button type="button" className={cls} disabled {...warm}>
          Waiting for your wallet…
        </button>
      )
    }
    return (
      <button type="button" className={cls} onClick={openWalletModal} {...warm}>
        Connect Wallet
        <span className="arr" aria-hidden="true">
          →
        </span>
      </button>
    )
  }

  if (chainId !== elysium.id) {
    return (
      <button
        type="button"
        className={`${cls} cbtn-warn`}
        disabled={isPending}
        {...warm}
        onClick={() =>
          switchChain({
            chainId: elysium.id,
            addEthereumChainParameter: {
              chainName: elysium.name,
              nativeCurrency: elysium.nativeCurrency,
              rpcUrls: [...elysium.rpcUrls.default.http],
              blockExplorerUrls: [elysium.blockExplorers.default.url],
            },
          })
        }
      >
        Switch to Elysium
        <span className="arr" aria-hidden="true">
          →
        </span>
      </button>
    )
  }

  return (
    <button type="button" className={`${cls} cbtn-on`} onClick={openWalletModal} {...warm}>
      <i className="live-dot" aria-hidden="true" />
      <span className="mono">{shortAddr(address)}</span>
    </button>
  )
}
