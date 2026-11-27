import { defineChain } from 'viem'
import { register } from './register'

const c = register.chain.value!

export const elysium = defineChain({
  id: c.id,
  name: c.name,
  nativeCurrency: { decimals: 18, name: c.currency, symbol: c.currency },
  rpcUrls: { default: { http: c.rpc } },
  blockExplorers: { default: { name: 'Elysium Explorer', url: c.explorer } },
  contracts: { multicall3: { address: c.multicall3 } },
  // read by the wallet modal for the network icon
  iconUrl: c.iconUrl,
} as const)
