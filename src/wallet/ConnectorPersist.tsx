import { useEffect } from 'react'
import { useAccount } from 'wagmi'
import { CONNECTOR_KEY } from '../config/wagmi'

/** Remembers the last connector so the next load reconnects silently. */
export default function ConnectorPersist() {
  const { connector, status } = useAccount()
  useEffect(() => {
    try {
      if (status === 'connected' && connector) window.localStorage.setItem(CONNECTOR_KEY, connector.id)
      if (status === 'disconnected' && !connector) window.localStorage.removeItem(CONNECTOR_KEY)
    } catch {
      /* storage unavailable */
    }
  }, [connector, status])
  return null
}
