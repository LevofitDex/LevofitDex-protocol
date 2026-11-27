# Levofit

**Launch it. Read the market.**

[![Live site](https://img.shields.io/badge/live-levofit.io-2a55fd?style=flat-square&labelColor=070707)](https://levofit.io)

Levofit is a launchpad and live market terminal for Elysium.

- **Chain:** Elysium (chain id 99901, gas in HYPE)
- **Contract address:** `TBA` (the slot in the top navbar reads "CA · coming soon" until it is published)

## Overview

Levofit reads public market data from Elysium pools and shows it in one place: a ranked market board, a live candlestick chart, and a wallet panel that only reads balances. Trading happens on the DEX through a deep link, never inside the site.

## Features

- Live candlestick chart (1m, 5m, 15m, 1h, 4h, 1d) with volume bars, fed by GeckoTerminal
- Market board of the top ten Elysium pools by 24h volume, refreshed every 60 seconds, with a pinned row for the Levofit token
- Click any board row to chart that token; the URL carries `?pool=` so views are shareable
- Wallet connection (wagmi v2, viem v2, ConnectKit) with a one-tap switch to Elysium and an automatic retry on connect errors
- "Buy LEVO on DEX" deep link with a confirmation screen showing the host, disabled until the contract address exists
- "Your holding" panel: balance and USD value, no profit or loss
- Animated contour-field hero, scroll reveals, count-up numbers, spotlight hover, and full `prefers-reduced-motion` support

## Links

- Site: https://levofit.io
- X: https://x.com/LevofitDex
- GitHub: https://github.com/LevofitDex/LevofitDex-protocol
- Explorer: https://explorer.elysium.kinetiq.xyz
- Whitepaper: [docs/whitepaper.md](docs/whitepaper.md)

## Develop

```bash
npm install
npm run dev
npm run build   # output goes to dist/
```

Set `VITE_WALLETCONNECT_PROJECT_ID` to enable the WalletConnect connector.

## License

MIT, see [LICENSE](LICENSE).
