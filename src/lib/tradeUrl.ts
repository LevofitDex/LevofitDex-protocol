import { register } from '../config/register'

export interface TradeTarget {
  url: string
  host: string
}

/**
 * Deep link to the pool page. Built from the register template, https only,
 * host must be on the allowlist. Only public pool identifiers go in the URL.
 */
export function buildTradeUrl(poolId: string | null | undefined): TradeTarget | null {
  const tpl = register.tradeUrl.value
  const hosts = register.tradeHosts.value ?? []
  if (register.tradeUrl.state !== 'stated' || !tpl || !poolId) return null
  if (!/^[0-9a-zA-Z]{20,80}$/.test(poolId.replace(/^0x/, ''))) return null
  try {
    const u = new URL(tpl.replace('{poolId}', encodeURIComponent(poolId)))
    if (u.protocol !== 'https:') return null
    if (!hosts.includes(u.hostname)) return null
    return { url: u.toString(), host: u.hostname }
  } catch {
    return null
  }
}
