import { useEffect } from 'react'
import { ConnectKitProvider, useModal } from 'connectkit'
import { elysium } from '../config/chain'
import { registerWalletOpener } from './walletBus'

// Theme values come from the logo palette (see styles.css :root provenance comment).
const customTheme = {
  '--ck-font-family': '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
  '--ck-border-radius': '4px',
  '--ck-accent-color': '#2a55fd',
  '--ck-accent-text-color': '#f6f7fd',
  '--ck-body-background': '#070707',
  '--ck-body-background-secondary': '#161616',
  '--ck-body-background-tertiary': '#050507',
  '--ck-body-color': '#f6f7fd',
  '--ck-body-color-muted': '#676868',
  '--ck-body-color-muted-hover': '#c8d8fc',
  '--ck-primary-button-background': '#161616',
  '--ck-primary-button-hover-background': '#050507',
  '--ck-primary-button-color': '#f6f7fd',
  '--ck-secondary-button-background': '#161616',
  '--ck-secondary-button-hover-background': '#050507',
  '--ck-focus-color': '#2a55fd',
  '--ck-overlay-background': 'rgba(5, 5, 7, 0.8)',
}

function Opener() {
  const { setOpen } = useModal()
  useEffect(() => {
    registerWalletOpener(() => setOpen(true))
    return () => registerWalletOpener(null)
  }, [setOpen])
  return null
}

export default function WalletHost() {
  return (
    <ConnectKitProvider
      theme="midnight"
      mode="dark"
      customTheme={customTheme}
      options={{ initialChainId: elysium.id, enforceSupportedChains: true }}
    >
      <Opener />
    </ConnectKitProvider>
  )
}
