import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import App from './App'
import LazyWalletHost from './wallet/LazyWalletHost'
import ConnectorPersist from './wallet/ConnectorPersist'
import ConnectGuard from './wallet/ConnectGuard'
import { wagmiConfig } from './config/wagmi'
import './styles.css'

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
        <ConnectorPersist />
        <ConnectGuard />
        <LazyWalletHost />
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>,
)
