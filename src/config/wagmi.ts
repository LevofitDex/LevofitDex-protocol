import { createConfig, createStorage, fallback, http } from 'wagmi'
import { coinbaseWallet, injected, walletConnect } from 'wagmi/connectors'
import { elysium } from './chain'

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined

const connectors = [
  injected({ shimDisconnect: true }),
  coinbaseWallet({ appName: 'Levofit', appLogoUrl: 'https://levofit.io/brand/logo-512.png' }),
  ...(projectId
    ? [
        walletConnect({
          projectId,
          metadata: {
            name: 'Levofit',
            description: 'Launch it. Read the market.',
            url: 'https://levofit.io',
            icons: ['https://levofit.io/brand/logo-512.png'],
          },
          showQrModal: false,
        }),
      ]
    : []),
]

const safeStorage = typeof window !== 'undefined' ? window.localStorage : undefined

export const wagmiConfig = createConfig({
  chains: [elysium],
  connectors,
  storage: createStorage({ storage: safeStorage as Storage, key: 'levofit' }),
  transports: {
    [elysium.id]: fallback(
      elysium.rpcUrls.default.http.map((url) =>
        http(url, { batch: true, timeout: 15_000, retryCount: 3, retryDelay: 400 }),
      ),
    ),
  },
})

export const CONNECTOR_KEY = 'levofit_connector'
