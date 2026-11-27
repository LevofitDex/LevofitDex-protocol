/**
 * Register: every external fact lives in exactly one record.
 * state: 'stated' (confirmed), 'absent' (does not exist yet), 'unconfirmed' (claimed, not verified).
 * Links store a URL only; the handle is derived. Unstated records never produce an href.
 */
export type RecordState = 'stated' | 'absent' | 'unconfirmed'

export interface Rec<T> {
  state: RecordState
  value: T | null
}

const stated = <T,>(value: T): Rec<T> => ({ state: 'stated', value })
const absent = <T,>(): Rec<T> => ({ state: 'absent', value: null })

export const register = {
  name: stated('Levofit'),
  domain: stated('levofit.io'),
  ticker: stated('LEVO'),
  tagline: stated('Launch it. Read the market.'),
  // Contract address: absent until the team states it. Both gate branches are live.
  ca: absent<string>(),
  x: stated('https://x.com/LevofitDex'),
  github: stated('https://github.com/LevofitDex/LevofitDex-protocol'),
  // Market list follows this record only. CA state has no effect on it.
  marketSource: stated('https://api.geckoterminal.com/api/v2/networks/elysium/trending_pools?include=base_token&page=1'),
  geckoBase: stated('https://api.geckoterminal.com/api/v2/networks/elysium'),
  // Own-token lookup; the address is appended only when the ca record is stated.
  ownTokenSource: stated('https://api.dexscreener.com/token-pairs/v1/elysium/'),
  // Trade deep link. Only hosts in tradeHosts can ever be opened.
  tradeUrl: stated('https://dexscreener.com/elysium/{poolId}'),
  tradeHosts: stated(['dexscreener.com']),
  chain: stated({
    id: 99901,
    hex: '0x1863d',
    name: 'Elysium',
    currency: 'HYPE',
    rpc: ['https://rpc.elysium.kinetiq.xyz', 'https://node.eleos.fun', 'https://rpc-elysium.perpme.fun'],
    explorer: 'https://explorer.elysium.kinetiq.xyz',
    multicall3: '0xcA11bde05977b3631167028862bE2a173976CA11' as const,
    iconUrl: 'https://levofit.io/brand/logo-512.png',
  }),
}

/** Derive the public handle from a stored profile URL. */
export function handleOf(url: string | null): string | null {
  if (!url) return null
  try {
    const seg = new URL(url).pathname.split('/').filter(Boolean)[0]
    return seg ? `@${seg}` : null
  } catch {
    return null
  }
}

/** A link is usable only when its record is stated and holds a value. */
export function linkOf(r: Rec<string>): string | null {
  return r.state === 'stated' && r.value ? r.value : null
}

/** Gate: any well-formed 0x address passes. Never rejects hex on case or checksum alone. */
export function isAddressLike(v: string | null | undefined): v is string {
  return !!v && /^0x[0-9a-fA-F]{40}$/.test(v)
}

export function caGate(): { mode: 'stated'; address: string } | { mode: 'absent' } {
  const { state, value } = register.ca
  if (state === 'stated' && isAddressLike(value)) return { mode: 'stated', address: value }
  return { mode: 'absent' }
}
