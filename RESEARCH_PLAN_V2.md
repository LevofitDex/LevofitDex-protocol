# Levofit — Implementation Plan v2 (research only, nothing built)
Supersedes sections 10–12 of `RESEARCH_PLAN.md` (sections 1–9 there still hold: palette, type, layout, animation values). Reference pages: https://ballast.finance and /terminal. Date of verification: 2026-11-27.
Legend: ✔ = checked live today (API call or `npm view`); ⚠ = from documentation/knowledge, verify when building; ✗ = problem found.

---
## A. Corrections and clarifications to the brief
1. **"Binary triangle" in the hero** is not a separate element. It is a *sailing-ship silhouette* (two triangular sails + hull + mast + pennant) drawn **inside the same WebGL shader** as the 0/1 matrix, tinted blue and sailing slowly across the page. The "big number" on the right is a DOM readout, "TARGET LEVERAGE NOW 10.0x" (a live number; becomes "Live leverage" when a position is open). Levofit must not copy the ship — it is Ballast's mark.
2. **CA in Ballast's navbar is truncated** (`CA 0xb56c…0a41`, mono 12px pill, 34px tall, inset 1px `#3b3b39` border, click copies, label flips to "Copied" for 1400 ms, full address in the `title` tooltip). Levofit asks for the **full** address — see §E.3 for the width problem this creates at 1366px.
3. **Ballast's "market board" is only a dropdown** (10 Hyperliquid perps, name + price). Levofit's GeckoTerminal/DexScreener board is a new, richer component; there is no reference to copy — it is designed from scratch in §G.
4. **Ballast's "connect wallet" is not wagmi/ConnectKit.** It calls `window.ethereum` directly to sign a Hyperliquid agent-approval typed message. Levofit's brief (wagmi + ConnectKit + Elysium 99901) is a different, more standard stack. What the connected wallet is *for* in Levofit (trading? token gating? portfolio?) is undecided — see §M.
5. **The reference is not a build-tool project.** Levofit will be a typed React app; "same look" is reproduced from measured values, not from copied files.

---
## B. Reference — extra detail captured for this pass

### B.1 Background matrix technique (exact)
- One `<canvas id="gl">` absolutely filling the 100vh hero; WebGL2 only (silently no canvas if unsupported); `premultipliedAlpha`, `antialias:false`.
- **Glyph atlas**: a 2D canvas draws `0` and `1` in Geist Mono 500, font-size **7.5px × dpr**, each cell **5×8 CSS px** (× dpr, dpr capped at **2**), uploaded as one texture; fragment shader samples the alpha channel, LINEAR filtering.
- Per fragment: cell index = `floor(fragCoord / cell)`; wave field `v∈[0,1]` from layered sine ribbons warped by simplex noise (`phase = y*36 + x*5 + noise*1.1*amp + t*.55`, plus slow bend `0.20·sin(1.4x + .22t) + 0.07·sin(3.7x − .31t)`); glyph choice `1` if `rand ≥ 0.86 − v*0.72`; `rand` is a hash re-rolled with `floor(t*1.8 + cellHash*7)` → each bit flickers ~1.8×/s, staggered per cell.
- Alpha = glyph coverage × `mix(.10, 1, v^1.25)` × edge-fade (smoothstep on uv diagonal and top/bottom 16%). Colour = per-ribbon grey tone `mix(.30,1,tone²)`.
- Pointer: lerped (.06) → gaussian ripple `exp(-d²·34)·sin(60d − 4t)` adds to `v`; strength eases .06/frame on enter/leave of the hero.
- Amplitude `amp = .7 + tension·1.2`, `tension = min(1, 1h-volatility / 0.02)` (market-reactive).
- rAF loop; with `prefers-reduced-motion` only the first frame is drawn. No resize debounce, no FPS cap, no visibility pause (weaknesses Levofit should fix).

### B.2 Navbar (64px, fixed)
Logo glyph (20px SVG, 3 paths) + wordmark 700 18px/-.04em · links 14px `#a6a6a2` (hover `#f1f1ee`, .2s) · `margin-left:auto` live price pill (`HYPE` label mono 13px + `<b>` value, tweened 450ms) · primary button (cream) · X icon button (38×38, 4px radius) · partner icon (20px, .62 opacity→1) · CA pill. Gaps 32px (12px ≤560). On scroll >30px: bg `rgba(16,16,16,.86)`, `backdrop-filter: blur(12px)`, border-bottom `#272726`, transition .3s. ≤1000px: links and price pill hidden. ≤560px: CA address hidden (label only).

### B.3 Hero
Headline 2 lines in `overflow:hidden` masks, 700, `clamp(44px,7.4vw,128px)`, lh .92, ls −.06em; line 1 `#fff`, line 2 `#6f6f6b`; reveal `translateY(105%)→0`, **1s `cubic-bezier(.2,.8,.2,1)`**, line 2 delayed .1s. Paragraph 17px, max 420px, fade .8s @ .45s. Button fade @ .6s. Readout fade @ .75s, right-aligned, big number `clamp(56px,7vw,112px)` ls −.06em with `x` suffix at .4em `#3b3b39`.

### B.4 Sections, cards, tiles (measured)
- Live strip: 4 cells, alternating `#101010/#171716`, cap label 11px mono + value 22px mono.
- Section header: `200px | 1fr` grid; caption "01 HOW IT WORKS" + h2 (second sentence muted via `<em>`).
- Cards are **square, hairline (1px `#272726`) panels**, never shadowed, never rounded; internal dividers are 1px gaps over `--line` background (the "grid of 1px gaps" trick used for `.msteps`, `.tgrid`, `.pfgrid`).
- Stat tiles: caption (mono 11px caps) above value; step cards add a monospace formula chip (`#171716`, 13px) and a big result (600 30px).
- Hover: row invert (white sweep), button arrow nudge, range thumb rotate. No card lift/glow/spotlight exists — Levofit adds these (§H).
- Scroll animation = one mechanism: `IntersectionObserver(threshold .12)` adds `.on` to `.fade` (opacity + translateY(20px), .8s `--ease`, stagger `(i%3)*.08s`); `.rule` lines `scaleX` 1.2s. One-shot. No parallax, no scroll progress, no smooth-scroll lib (native `scroll-behavior:smooth`).

### B.5 Footer
Single row on `#040404`, border-top `#272726`, 12px `#3b3b39`: disclaimer sentence left ("…Trades are real… can lose your entire margin."), right = three legal links (Terms of Service · Privacy Policy · Risk Disclosure; 18px gap, hover → white). Wraps on mobile. Padding 28/48.

### B.6 Terminal — structure and columns
Grid: `main.ws` = columns `1fr 372px`, rows `1fr 236px`; chart panel top-left, **side panel spans both rows on the right**, bottom-left = tabs panel. Top bar 52px.
- **Top bar cells** (left→right): logo | view tabs (Trade · Portfolio · Advisor* · Rewards · Docs↗; 13px, active = white + 2px underline inset 12px) | market selector (`HYPE` 18px 700 + `PERP` 9px mono inset-bordered badge + chevron; menu 260px) | big price (20px 600) | `24H` | `VOLUME 24H` | `OPEN INTEREST` | `FUNDING 1H` | `VOLATILITY 1H` | `RISK TARGET` | `Funds` outlined button. Stat labels 10px mono caps `#6f6f6b`, values 13px mono `#cdcdc8`; cells separated by 1px lines, alternating surface.
- **Chart toolbar** 40px: `1m 5m 15m 1h 4h 1d` (mono 11px; active = `#1f1f1e` bg + white), OHLC legend (`O H L C` labels `#6f6f6b`, values `#cdcdc8`, % coloured), key (gold = Leverage, red dashed = Liquidation).
- **Bottom tabs** (38px bar; active tab takes `--bg`, 1px bridge): 
  - DECISIONS — `Time | Call | Leverage | Reason | By` (grid `84 76 130 1fr auto`)
  - ACCOUNT — 5 key/value rows in 3 columns: Account value, Available, Address, Signing, Size cap
  - MODEL — 9 rows: Decider, Cadence, Risk target, Volatility 1h, Volatility trend, Shock multiplier, Elysium anchoring, Elysium block, Your anchored records (+ hint line)
  - RECORDS — `Closed | Position | Leverage path | Fingerprint | Elysium | (verify)`; expandable rows with per-move sub-table and a Verify result (`.vr.ok` green / `.vr.bad` red)
- **Right panel** header strip: `CONNECT` (left cap) · `MAINNET` (right cap), 14px/20px padding, `#171716`. Body: 34px 700 h3, 14–15px `#a6a6a2` paragraph, cream CTA (16px padding, full width), 3 numbered steps with hairlines (`01` mono 11px `#6f6f6b`).
- **Wallet states observed in source**: Connect → (no provider message) → waiting → signature → registering → Ticket → Live position (see RESEARCH_PLAN §7).

### B.7 Candlestick facts (answers the brief)
- **Library: TradingView Lightweight Charts v4.2.3, vendored** (`/lwc.js`, 164 KB, Apache-2.0). *Not* the TradingView widget, *not* an iframe. The small TV logo bottom-left is the library's attribution (dimmed to .35 opacity).
- **Data source**: the Ballast server proxies Hyperliquid candles via `GET /api/candles?coin=HYPE&interval=5m`. The raw Hyperliquid API behind it is public (✔ I called `POST https://api.hyperliquid.xyz/info {"type":"candleSnapshot",…}` → returned OHLCV with fields `t,T,s,i,o,c,h,l,v,n`).
- **Real-time mechanism = polling, not websockets**: `/api/state` every 1s gives the live price; `liveCandle()` mutates the last bar (`close=px`, extend high/low) and calls `series.update()`; full candle refetch every **12s**, or immediately (throttled 2.5s) when the wall-clock passes `bar.t + interval`. Timeframe is remembered in `localStorage('tf')`; default 5m; initial visible range = last 140 bars + 6 bars right offset; times shifted by local TZ offset because the lib is UTC-only.
- **Series**: candlestick (up `#22ab94`, down `#f23645`), histogram volume on its own price scale (top margin .86, alpha .35), stepped line series for leverage on a **left** price scale (fixed range 1–10, `#f0b90b`, width 2), price lines LIQ (red, dashed) and ENTRY (grey, dotted), markers (arrowUp/arrowDown) for each decision. Crosshair mode 0 (free), grid `#1c1c1b`, borders `#272726`, 11px Geist Mono.

---
## C. Candlestick implementation plan for Levofit

### C.1 Option comparison
| Option | Styling control | Live data | Verdict |
|---|---|---|---|
| **lightweight-charts (open source, Apache-2.0)** | Total (colours, fonts, scales, markers, price lines, custom primitives in v5) | Any data you feed it (REST+WS or polling) | **Recommended** |
| TradingView Advanced Charts / widget embed | Theme-level only for the free widget; full control needs a licensed library | Widget: TV's own symbols (HYPE yes, Elysium DEX tokens no) | ✗ Can't show Elysium token, can't match design |
| DexScreener embed (iframe) | Query-string theming only | Their data, one pair | ✗ Fallback/"view on DexScreener" link only |
| Roll your own canvas | Total | Any | ✗ Wasted effort vs LWC |

**Decision: lightweight-charts**, wrapped in a thin React component, fed by a `CandleSource` abstraction with two implementations:

### C.2 Two feeds (because "HYPE or own token" are different instruments)
1. **HYPE perp (reference parity)** — **Hyperliquid public API** ✔
   - History: `POST https://api.hyperliquid.xyz/info` `{type:"candleSnapshot", req:{coin, interval, startTime[, endTime]}}` — ✔ CORS `*`, intervals 1m 5m 15m 1h 4h 1d supported. ⚠ Returns at most ~5000 most-recent candles per query; page back with `endTime` for scroll-left history.
   - Live: **WebSocket `wss://api.hyperliquid.xyz/ws`** ✔ (HTTP 101 upgrade confirmed). Subscribe `{"method":"subscribe","subscription":{"type":"candle","coin":"HYPE","interval":"5m"}}` for streaming candles; `{"type":"allMids"}` or `activeAssetCtx` for stats. ⚠ Message shapes and 60 s idle-ping rule are from documentation; confirm against a live socket during build.
   - Stats bar source: `POST /info {type:"metaAndAssetCtxs"}` ✔ (returns universe + per-asset ctx: `markPx, midPx, prevDayPx, dayNtlVlm, openInterest, funding, oraclePx, premium`).
2. **Own token / any Elysium pool (DEX)** — no websocket exists on the free APIs:
   - **Candles: GeckoTerminal** `GET /api/v2/networks/elysium/pools/{pool}/ohlcv/{minute|hour|day}?aggregate=N&limit=…&currency=usd` ⚠ (aggregate: minute 1/5/15, hour 1/4/12, day 1 → maps exactly onto 1m 5m 15m 1h 4h 1d). ✗ **Rate-limited hard**: I received HTTP 429 after roughly a dozen calls in about a minute from one IP. Gecko's `trending_pools` response is `Cache-Control: max-age=30, s-maxage=60` and `access-control-allow-origin: *` ✔.
   - **Pair discovery + live price + stats: DexScreener** `GET https://api.dexscreener.com/token-pairs/v1/elysium/{CA}` ✔ (HTTP 200, CORS `*`). Returns per pair: `pairAddress` (a 32-byte **Uniswap v4 pool id** on Elysium, quote = native HYPE `0x000…000`), `priceUsd`, `priceNative`, `priceChange{m5,h1,h6,h24}`, `txns{m5,h1,h6,h24}{buys,sells}`, `volume{…}`, `liquidity{usd,base,quote}`, `fdv`, `marketCap`, `pairCreatedAt`, `info{imageUrl,header,websites,socials}`. DexScreener has **no public OHLCV endpoint** — it cannot be the candle source.
   - Verdict: DexScreener = *discovery, price, stats*; GeckoTerminal = *candles*.

### C.3 Real-time strategy
| Feed | Transport | Cadence | Mechanics |
|---|---|---|---|
| HYPE candles | **WebSocket** `candle` subscription | push | `series.update()` on every message; on interval rollover the new bar arrives as a new `t` |
| HYPE stats | WebSocket `activeAssetCtx` (⚠) or REST `metaAndAssetCtxs` every 5s fallback | push / 5s | tween values (400ms cubic-out) |
| Own-token live price | DexScreener poll | **5 s** | patch forming candle (`close=px`, extend H/L) exactly like the reference's `liveCandle()` |
| Own-token candles | GeckoTerminal poll | **15–30 s** + on rollover (throttled) | refetch last ~3 bars and merge, full history only on pool/timeframe change |
| Market board | GeckoTerminal `trending_pools` | **60 s** (matches `s-maxage=60`) | single request; client dedupes |
| All polls | `visibilitychange` pause, `AbortController`, exponential backoff on 429/5xx, `Retry-After` respected, jitter ±15% |
| WS | auto-reconnect (1s→30s backoff), re-subscribe, resync last 200 candles after reconnect, "LIVE / RECONNECTING" dot in toolbar |

**Rate-limit solution (recommended):** a tiny **edge proxy** (Cloudflare Worker or Vercel Edge function) with a 15–60 s cache in front of Gecko and DexScreener so *all* visitors share one upstream call. Client tries proxy first, falls back to direct on error. Without it, Gecko's free limit will fail under real traffic.

### C.4 Chart details Levofit should do better than the reference
- Forward-fill empty intervals for thin DEX pools (⚠ Gecko omits buckets with no trades; the Ballast pair has ~$26k liquidity ✔ so gaps will be common): fill with flat candles at previous close, volume 0, optional toggle "Hide empty candles".
- Price formatting uses the reference's `pxd()` rule (≥100→2dp … <.01→7dp) **plus** sub-penny compression for tiny token prices (e.g. `0.0₅7470`) — the token is ~$0.0000747 ✔, so 7dp is not enough.
- OHLC legend + % change + volume in the legend; crosshair snaps to bar; legend resets to last bar on leave (reference behaviour).
- Right-click/long-press "scroll to realtime" button, auto-follow only when the user is at the right edge.
- Timeframe switcher 1m 5m 15m 1h 4h 1d persisted per feed; chart-type toggle (candles/line/area) as a premium add.
- Price-axis last-value tag + countdown to bar close (inside the tag).
- Volume histogram on a separate scale (top margin .86 like the reference).
- Optional overlays: own-token markers for the user's wallet buys/sells (needs wallet history source — future).
- Styling tokens identical to the Levofit palette (chart is the only place colour is used — keep this rule).
- **Lightweight Charts version**: reference uses **4.2.3**; current npm is **5.3.0** ✔. v5 changes: series are added with `chart.addSeries(CandlestickSeries, opts)`, markers via `createSeriesMarkers()`, panes are native (volume can be a real pane). Recommendation: **build on 5.3.0** (new project, no legacy), and budget a half-day for API differences. Apache-2.0 attribution (TradingView logo/NOTICE link) must remain visible — do not hide it.

**Recommended approach (one line):** *lightweight-charts 5.3.0 + Hyperliquid REST/WS for HYPE + DexScreener (price/pair) with GeckoTerminal (candles) behind a cached edge proxy for the Elysium token.*

---
## D. Library versions (npm checked 2026-11-27 ✔ unless noted)
| Package | Pin | Note |
|---|---|---|
| react / react-dom | **18.3.1** | ✗ not 19: ConnectKit 1.9.2 peer deps are `react 17.x \|\| 18.x` |
| @types/react | 18.3.x (latest 18.3.32) | |
| wagmi | **2.19.5** | ✗ npm `latest` is **3.7.11**; brief says v2 and ConnectKit needs `wagmi 2.x` → pin `~2.19.5` |
| viem | **2.58.8** | peer of wagmi 2 / ConnectKit (`2.x`) |
| connectkit | **1.9.2** | peers: viem 2.x, wagmi 2.x, react 17/18, react-query ≥5 |
| @tanstack/react-query | **5.108.4** | required by wagmi 2 |
| lightweight-charts | **5.3.0** | (4.2.3 = reference parity) |
| vite | **7.3.8** (8.4.0 is current) | choose 7.x unless `@vitejs/plugin-react@6.3.0` peer demands 8 — check at install |
| typescript | **5.9.3** | (7.0.2 is current latest; too new for the wagmi/viem type surface — avoid) |
| @vitejs/plugin-react | 6.3.0 ⚠ match to chosen Vite | |
| react-router-dom | 7.18.7 | routes: `/`, `/terminal`, `/docs`, legal |
| lenis | 1.3.29 | smooth scroll + parallax driver (landing only) |
| motion | 14.14.0 | `motion/react` for count-up, reveal, layout transitions |
| @fontsource-variable/geist | 5.3.0 | self-hosted, avoids Google Fonts request |
| @fontsource-variable/geist-mono | 5.3.0 | |
| zustand | 5.1.0 | tiny stores: market, chart, wallet-ui |
| vitest | 5.1.2 ⚠ | unit tests (formatters, aggregator, volatility) |
| @playwright/test | latest — verify | viewport matrix + visual regression |
| GSAP | not used | Lenis + motion + CSS covers it; avoids licence/size |
WalletConnect needs a **Project ID** (free, cloud.reown.com) — required by ConnectKit's default config.

---
## E. Wallet & chain (wagmi v2 + viem v2 + ConnectKit)
1. **Elysium chain (viem `defineChain`)**: `id 99901` ✔ (RPC `eth_chainId` → `0x1863d` = 99901), RPC `https://rpc.elysium.kinetiq.xyz` ✔ (live, block ≈ 11.5M), block explorer `https://elysium.kinetiq.xyz` (tx path `/tx/{hash}` ✔ from reference), native currency HYPE, 18 decimals ⚠ (verify). Transports: `http()` with the RPC; optional fallback. Also include Arbitrum One if deposits (reference funds flow uses Arbitrum USDC) are in scope — undecided.
2. **Connectors**: injected (MetaMask/Rabby), WalletConnect (project id), Coinbase Wallet; ConnectKit `getDefaultConfig` adapted to `createConfig`.
3. **Button — the three states you asked for, plus one**: render with `ConnectKitButton.Custom` so the cream-button design is ours, not ConnectKit's.
   - **Disconnected**: "Connect wallet →" (cream `#f1f1ee`, black text, 4px radius, arrow nudge).
   - **Connecting**: disabled (opacity .35), label "Waiting for your wallet…", status line below.
   - **Connected**: outlined pill: status square (white, 2s blink) + `0x1234…abcd` + balance in HYPE; click opens ConnectKit profile modal (copy, disconnect, switch).
   - **(4th, strongly recommended) Wrong network**: "Switch to Elysium →" (uses `useSwitchChain`; `chainId ≠ 99901`).
   - Errors: user-rejected (`4001`) → "Cancelled in the wallet."; no provider → "No browser wallet found" with a mobile deep-link/WalletConnect fallback.
4. **Right panel 'wallet states'** in the terminal: Connect panel → (after connect) Account summary (address, chain, HYPE balance, token balance). What happens beyond that depends on the product (§M).
5. **CA slot in the navbar (full address, click-to-copy)**. Full 42-char address in 12px mono ≈ 300px + padding ≈ 340px. Measured budget at **1366px**: logo ~100 + 5 links ~420 + price ~120 + button ~150 + icons ~76 + gaps (32×6) ≈ 1,060 + 340 = 1,400 > 1,302 available ✗. Recommendation: full address at **≥1440**; at 1366 collapse the ticker pill into the marquee bar and shrink gaps to 20px (fits); <1280 middle-truncate (`0xb56c064e…19510a41`); <640 show `CA` chip that opens a bottom sheet with the full address + copy. Always keep the full address in `title`/`aria-label`; copy via `navigator.clipboard` with `execCommand` fallback; "Copied" state 1.4s (reference) + toast for a11y (`aria-live="polite"`).
6. **Safety**: never request signatures on connect; no private keys anywhere; ENS/format via viem `getAddress` checksum; CSP restricting `connect-src` to the 5 API hosts + WalletConnect.

---
## F. Market board (GeckoTerminal + pinned own token)
- **Source**: `GET /api/v2/networks/elysium/trending_pools` ✔ (returns **20** pools; I'll show top **10**). Per pool ✔: `name`, `address`, `pool_created_at`, `base_token_price_usd`, `price_change_percentage{m5,m15,m30,h1,h6,h24}`, `volume_usd{m5…h24}`, `reserve_in_usd` (liquidity), `fdv_usd`, `market_cap_usd`, `transactions{…buys,sells,buyers,sellers}`; relationships `base_token`, `quote_token`, `dex`. Use `?include=base_token,quote_token,dex` for names/symbols/images ⚠.
- **Poll 60 s** (✔ matches `s-maxage=60`), visibility-paused, shared by the marquee and the board (one request, two consumers).
- **Row #1 pinned = own token** from DexScreener `token-pairs/v1/elysium/{CA}` ✔ → choose the pair with the highest `liquidity.usd`; show "PINNED" tag, token image (`info.imageUrl`), distinct surface (`--s2`) and a 2px white inset left rule. If the own token also appears in trending, remove the duplicate from the 10. Refresh own row every **5 s** (separate cadence from the 60 s board).
- **Columns**: `#` · Pool (pair name + DEX badge + age) · Price (sub-penny aware) · 5m · 1h · 24h (coloured % — chart-colour rule relaxed to chips only) · Volume 24h · Liquidity · FDV · Txns (buy/sell split bar).
- Behaviours: click row → load that pool in the chart (Gecko candles by pool id); sort by header (client-side); price cell **flash** on change (bg `#1f1f1e`→transparent 700ms like `rowin`); skeleton rows on first load (shimmer disabled for reduced motion); keyboard navigation (↑↓ Enter); empty/error state with retry and "Data delayed" stamp; "Updated 12s ago" caption.
- Where it lives: a **MARKETS tab** in the bottom panel (desktop) and a full-screen sheet from the market selector (mobile). The reference's dropdown becomes a compact version of the same data.

---
## G. Terminal layout for Levofit (must beat the reference)
Keep: one-screen shell, chart-left / panel-right, hairline grid, tab strip. Improve:
- Stat cells get **sparklines** (60-point micro canvas, 1px `#a6a6a2`) and **count-up on first load**; changed values pulse once.
- **Stats bar items**: price, 24h %, volume 24h, open interest, funding 1h, volatility 1h (HYPE: from Hyperliquid ctx ✔ fields; volatility computed client-side from 1m closes: EWMA of squared returns × √60 — same public definition the reference docs describe; for the own token volatility from Gecko 1m candles).
  - ⚠ Own token (DEX spot) has **no open interest and no funding** — show `—` with tooltip "spot token" or substitute **Liquidity** and **FDV**. Decide in §M.
- Resizable bottom panel (drag the hairline; 180–420px), remembered in localStorage.
- Panel transitions: `swap` animation kept; connect panel gains live network/gas line.
- Keyboard: `1–6` timeframes, `M` markets, `/` focus search, `C` copy CA.
- Status footer slim bar: feed health (HL WS, Gecko, Dex), last update times, block number from Elysium RPC.
- Tabs: DECISIONS / ACCOUNT / MODEL / RECORDS retained **only if Levofit has equivalents** (they are Ballast's agent semantics); default plan = **MARKETS · TRADES · ACCOUNT · INFO** (§M).

---
## H. Landing page — "more premium" spec
**Principles**: keep the black/hairline/mono discipline; add depth, light and physical motion; never decoration without data.
1. **Hero background (replace the binary matrix)** — recommendation: a **WebGL2 contour/topography field** (raw WebGL, no three.js, ~6 KB shader): domain-warped simplex noise drawn as thin iso-lines (marching-contour look via `fract`+`fwidth` AA), monochrome with one brand accent for the "waterline" level; the iso-level of the accent line **rises/falls with live volatility** (data-driven, like Ballast's tension but visible); pointer = soft lens/refraction of lines + subtle chromatic split; slow 60s time loop; film-grain/vignette overlay; adaptive quality (DPR 1–2, auto-drop to 30fps + lower octave count if frame time >18 ms for 1s). Alternative B (if brand is "binary-ish"): depth-parallax glyph rain with 3 layers. Final choice waits on brand assets.
2. **Hero content**: masked 2-line headline reveal (reuse 1s `--ease`), plus a **live market card** (right) instead of a single number: big count-up value + mini sparkline + bid/ask-style tiles; CTA pair (primary cream, secondary outlined).
3. **Marquee/ticker** (full-width 40px bar under nav or between hero and strip): live items = HYPE (HL), own token (Dex), top trending pools (Gecko) with price + 24h %; CSS `translateX` loop, duration `≈ contentWidth / 40px/s`, duplicated track for seamlessness, pauses on hover/focus, `mask-image` edge fade; updates in place without restarting the animation; reduced motion → static horizontally scrollable row.
4. **Scroll progress bar**: 2px fixed under nav, `scaleX` origin left, white→`#a6a6a2` gradient; implemented with CSS `animation-timeline: scroll(root)` ⚠ (progressive enhancement) with rAF fallback.
5. **Scroll reveal**: IntersectionObserver (threshold .12, `rootMargin:-8% 0`) + motion variants; stagger 80ms; reveal types: fade-up (20px), mask-up (headlines), line-draw (rules), number count-up; one-shot; `will-change` only during animation.
6. **Parallax**: Lenis (lerp ≈ .1, wheel multiplier 1) drives CSS vars (`--sy`); hero layers translate at 0.15 / 0.3 / 0.5 of scroll; section decorative grid lines at 0.08; images/cards never parallax (keeps text crisp); disabled on touch and reduced motion.
7. **Spotlight hover**: cards track pointer via `--mx/--my` set in `pointermove` (rAF-throttled); `radial-gradient(240px circle at var(--mx) var(--my), rgba(255,255,255,.08), transparent 70%)` overlay plus a 1px border highlight using a masked second gradient; touch devices → no hover, use `:active` tint.
8. **Count-up numbers**: rAF, cubic-out (same `1-(1-k)^3` as reference), 1.2s on reveal, tabular-nums, respect decimals/suffix; live values afterwards tween 450 ms.
9. **Sections** (structure mirrors Ballast so nothing is missed; copy is Levofit's own): 01 How it works (interactive explainer), 02 On-chain record/anchor (bit-flip + hash demo — reusable concept), 03 The decider/model, 04 The math (live formulas + SVG curve), live strip, CTA band (inverted light), Footer. Additions: **Markets preview** (the board, 5 rows), **Security/Proof** strip, **FAQ**, **Roadmap**, **Token/CA card** (full address + copy + links).
10. **Footer**: reference structure + wordmark, 3 columns (Product / Docs / Legal), social icons, CA copy, risk disclaimer, build/version stamp.
11. **Typography**: Geist variable + Geist Mono, exact scale from RESEARCH_PLAN §2 but with fluid `clamp()` for 360–1440 (see §I).
12. **Micro-details**: view-transition-style route fades (View Transitions API ⚠ progressive), custom focus ring, selection colour, scrollbar styling, hairline grid overlay on hero (1px lines every 120px at 4% white), cursor-aware glow on primary buttons.

---
## I. Responsive & motion-safety
**Viewports to ship and test**: **360, 390, 430** (phones) · **1366, 1440** (laptops) plus sanity at 768 and 1920.
| Range | Behaviour |
|---|---|
| ≥1440 | Full nav incl. full CA; terminal grid `1fr 372px`; container 1320 |
| 1366–1439 | CA full but ticker pill moves to marquee, nav gap 20px; terminal same grid |
| 1000–1365 | CA middle-truncated; side panel 340px |
| 640–999 | Single column; nav = logo + CA chip + primary + menu; hero stacked; terminal stacked (chart 420 → panel → tabs) |
| 430 / 390 / 360 | gutters 16–18px; hero h1 clamp floor 40px; strip 2×2; marquee 32px; tables become cards; chart 280px; tab bar horizontally scrollable; sticky bottom CTA "Connect wallet" in terminal |
- Fixes vs reference: no horizontal overflow at 375 (reference overflowed to 401px ✗), `100dvh` instead of `100vh` for mobile Safari, safe-area insets, 44px minimum touch targets, no hover-only affordances.
- **prefers-reduced-motion**: WebGL hero → single static frame (or pre-rendered poster WebP); marquee → static scrollable row; Lenis off; parallax off; count-up → final value immediately; reveals → instant opacity (no translate); spotlight → static subtle gradient; progress bar stays (it's information); chart updates still apply but no tweening; skeleton shimmer off; all `transition/animation` ≤ .01s (reference rule, kept).
- Also: pause WebGL/marquee when tab hidden or hero off-screen (IntersectionObserver), `Save-Data`/low-power → poster.

---
## J. File & component inventory (nothing created)
```
levofit/
├─ index.html  vite.config.ts  tsconfig.json  package.json  .env.example  eslint/prettier configs
├─ public/  logo.svg  favicon.svg  og.png  poster-hero.webp  robots.txt  fonts/ (optional)
├─ edge/                      # separate deploy
│   └─ proxy.ts               # cached passthrough: gecko + dexscreener (15–60s)
├─ src/
│  ├─ main.tsx  App.tsx  routes.tsx
│  ├─ config/        chains.ts (elysium)  wagmi.ts  env.ts  constants.ts (CA, API hosts)
│  ├─ styles/        tokens.css  base.css  typography.css  motion.css  nav.css  hero.css  sections.css  terminal.css  board.css  docs.css  responsive.css  reduced-motion.css
│  ├─ lib/
│  │   ├─ format.ts (usd, pxd/pxf, subpenny, big, pct)   tween.ts   clipboard.ts   a11y.ts
│  │   ├─ poll.ts (visibility-aware poller, backoff, jitter)   ws.ts (reconnecting socket)
│  │   ├─ volatility.ts (EWMA σ)   liquidation.ts (formulas)   hash.ts (sha256 helper)
│  ├─ data/
│  │   ├─ hyperliquid.ts (candleSnapshot, metaAndAssetCtxs, ws channels)
│  │   ├─ geckoterminal.ts (trending_pools, ohlcv, tokens)
│  │   ├─ dexscreener.ts (token-pairs)
│  │   ├─ elysium.ts (RPC block number, tx links)
│  │   ├─ candles/ CandleSource.ts  hlSource.ts  geckoSource.ts  aggregator.ts (forming candle, forward-fill)  intervals.ts
│  │   └─ queries.ts (react-query keys/options)
│  ├─ store/         market.ts  chart.ts  ui.ts  (zustand)
│  ├─ hooks/         useReducedMotion  useInView  useCountUp  useSpotlight  useScrollProgress  useLenis  useCopy  useMedia  useLiveStats
│  ├─ components/
│  │   ├─ common/    Button  IconButton  Cap  Hairline  Segmented  PickChips  RangeInput  Switch  Tabs  Tooltip  Toast  Skeleton  Sparkline  FlashValue  Badge  Drawer  Sheet  KV  Spotlight  Reveal  CountUp
│  │   ├─ nav/       Nav  Logo  NavLinks  PricePill  CAButton  SocialIcons  MobileMenu  ScrollProgress
│  │   ├─ wallet/    ConnectButton (ConnectKitButton.Custom)  WalletStatus  NetworkGuard  ConnectPanel  Providers.tsx
│  │   ├─ landing/   Hero  HeroShader (+ shader.glsl.ts)  HeroCard  Marquee  LiveStrip  Explainer  PrincipleRows  ProofSection (BitGrid, HashView, ChainTicker)  DeciderSection (CaseList, ProbMeter)  MathSection (Formula, CurveSvg)  MarketsPreview  Faq  Roadmap  TokenCard  CtaBand  Footer
│  │   ├─ terminal/  TerminalShell  TopBar  MarketSelect  StatCells  ChartPanel (LwcChart.tsx, Legend, TimeframeBar, FeedStatus)  SidePanel  ConnectView  AccountView  BottomPanel (MarketsTab, TradesTab, AccountTab, InfoTab)  MarketBoard (Row, Pinned, Sort)  StatusBar
│  │   └─ docs/      DocLayout  Toc  ArchDiagram  Prose
│  ├─ pages/         Landing  Terminal  Docs  Terms  Privacy  Risk  NotFound
│  └─ test/          format.test  volatility.test  aggregator.test  sources.test (mock fetch)
└─ e2e/              viewports.spec (360/390/430/1366/1440)  reduced-motion.spec  wallet.spec (mock connector)  visual/
```

## K. Build phases (when brand assets arrive)
0. Scaffold + tokens + fonts + routing (pins from §D). 1. Common components + nav + footer + reveal system. 2. Hero shader + marquee + count-up + progress + parallax. 3. Landing sections. 4. Data layer (HL REST/WS, Dex, Gecko, proxy) with mocks + tests. 5. Chart + feed switching + timeframe + legend. 6. Stats bar + market board + pinned row. 7. Wagmi/ConnectKit + chain + 4 button states + panel states. 8. Docs/legal. 9. Responsive matrix + reduced motion + a11y (axe) + perf (Lighthouse, WebGL budget) + visual regression. 10. Security headers/CSP, SEO/OG, deploy to levofit.io.
**Acceptance**: no overflow at 360/390/430; LCP < 2.5s on mid phone (poster first, shader after idle); chart renders first candles < 1.5s; WS reconnect < 5s; board updates every 60s ± jitter with no layout shift; reduced-motion passes manual audit; Lighthouse a11y ≥ 95.

## L. Risks
- Gecko free-tier 429s (observed ✗) → proxy + cache mandatory for production.
- Thin liquidity (~$26k for the example pool ✔) → gappy candles and volatile price; forward-fill + disclaimer.
- Uniswap v4 pool ids are 32 bytes — Gecko pool addressing must use that id (✔ pairAddress format); verify the Gecko pool path accepts it before building (⚠).
- wagmi 3 is `latest`; pin 2.x explicitly or installs will break ConnectKit.
- Hyperliquid WS shapes unverified in this research (101 upgrade only ✔).
- Lightweight Charts v5 API differs from the reference (v4.2.3) — don't mix docs.
- Hero shader on low-end mobiles → adaptive quality + poster.
- Do not reuse Ballast's name, logo, ship, copy, CA, or partner links.

## M. Open questions (answers needed before build)
1. **Levofit's product**: perp leverage manager like Ballast (needs a backend and Hyperliquid agent flow), a token/market dashboard, or both? This decides the right-panel content after connect and whether DECISIONS/MODEL/RECORDS tabs exist.
2. ~~Primary chart default~~ **DECIDED (2026-11-27): own token.** See §N.
3. **Own token contract address on Elysium** and pool id (placeholder until supplied — I did **not** use Ballast's CA).
4. WalletConnect Project ID; hosting target (Cloudflare Pages + Worker recommended for the proxy).
5. Brand: logo SVG, accent colour (stay monochrome + chart colours?), hero direction (contour field vs glyph rain), tone of voice.
6. Do you want Arbitrum/USDC deposit flows (as in the reference Funds drawer) or Elysium-only?
7. Is a Docs site in scope for launch, and who writes the legal pages?

---
## N. Decision log — default chart = own token (2026-11-27)
**Consequences for the plan** (these override earlier "HYPE default" wording in §C, §G and §H):
1. **Default feed** = Elysium own-token pool: DexScreener (pair discovery, 5 s price) + GeckoTerminal (candles, 15–30 s) through the cached edge proxy. The edge proxy moves from "recommended" to **required before launch**.
2. **HYPE perp becomes a secondary, switchable feed** (Hyperliquid REST/WS). Keep the `CandleSource` abstraction; build the Hyperliquid source after the token feed, it is no longer on the critical path.
3. **Stats bar for the own token** (spot DEX token has no OI or funding): `Price · 24h % · Volume 24h · Liquidity · FDV · Txns 24h (buys/sells) · Volatility 1h`. Source: DexScreener `priceUsd`, `priceChange.h24`, `volume.h24`, `liquidity.usd`, `fdv`, `txns.h24`; volatility from Gecko 1m candles (EWMA σ × √60). When the user switches to HYPE, the bar swaps to `Price · 24h · Volume · Open interest · Funding 1h · Volatility 1h · Mark vs oracle`. Cell count/width stay fixed so the bar doesn't jump.
4. **Chart specifics now mandatory**: sub-penny price formatting (token ≈ $0.0000747 on the reference pair), forward-filled empty intervals (thin pools), price axis in USD with a "priced in HYPE" toggle (`priceNative`), wide autoscale margins for 10x intraday swings (24h change on the sample pair was +1200%).
5. **Real-time** for the default feed = polling only (no websocket available on free APIs). If sub-5s feel is wanted later: investigate Uniswap v4 `Swap` log subscription on Elysium RPC (websocket endpoint unverified) — treat as a stretch goal.
6. **Pinned row #1 in the board and the ticker's first item** are the same token as the default chart, so selecting nothing shows it. Hero live card, marquee lead item and CA card all bind to the single `ownToken` store.
7. **Blocker**: Levofit's own token CA and pool id are still unknown. Nothing can be wired or tested end-to-end until they exist; until then the plan uses a dev placeholder token chosen from `trending_pools`, clearly labelled, never Ballast's CA.
8. **Removed from default UI**: funding/OI/leverage line/liquidation line (Hyperliquid-only). They return only if the product answer in §M.1 is "perp leverage manager".

---
## O. Switchable chart — board row click loads that token (2026-11-27)
**Rule:** default = own token; clicking any board row (pinned #1 + trending 2–10) loads that token's chart; the active row is highlighted.

1. **Single source of truth**: store `activePool = {network:'elysium', poolId, baseSymbol, quoteSymbol, source:'dex'|'hl'}` (zustand `chart.ts`), initialised to the own-token pool. Chart, top bar, stats bar, legend, document title (`$price SYMBOL · Levofit`) and board all read it. Selection also written to the URL (`/terminal?pool=<id>`) so it is shareable and survives reload; invalid/unknown id falls back to own token.
2. **Board → chart flow**: row click/Enter → `setActivePool()` → (a) cancel in-flight candle requests (`AbortController`), (b) clear series and show a 150 ms skeleton overlay on the chart only (no layout shift), (c) fetch Gecko OHLCV for that pool at the current timeframe, (d) restart the 5 s price poll for the new pair (DexScreener `token-pairs/v1/elysium/{baseTokenAddress}`; Gecko trending rows give the base token address through `relationships.base_token`), (e) rebuild stats bar, (f) `fitContent` to the last ~140 bars. Timeframe is kept; per-pool candles are cached in react-query for 30 s so flipping back is instant.
3. **Active-row highlight** (design): row surface `--s3` (#1f1f1e), 2px white inset left rule, symbol in `--w0`, small "LIVE ●" tag on the right (2 s blink, static under reduced motion); `aria-selected="true"` on the row, `role="listbox"/"option"`, roving tabindex, ↑/↓ moves, Enter selects. Transition: background .2 s, rule `scaleY` .25 s `--ease`. The pinned own-token row keeps its own "PINNED" tag in addition to the active highlight. If the active token drops out of the 60 s trending refresh it **stays loaded and stays shown as an extra highlighted row at the bottom** labelled "Viewing" rather than vanishing.
4. **Where the board must be visible while charting**: desktop = MARKETS tab in the bottom panel is the *default tab* (so selection and highlight are visible next to the chart); mobile = a sticky "Markets" button in the chart toolbar opens a sheet; selecting a row closes the sheet and scrolls the chart into view.
5. **Pair-vs-token edge cases**: tokens with several pools → use the highest-liquidity pool (same rule as the pinned row) and show a small pool picker (DEX · fee · liquidity) in the chart toolbar. Pools with <2 candles → empty state "Not enough trades yet" with the live price still shown. Gecko 429 → keep the previous data, show "Data delayed" in the feed-status dot, retry with backoff.
6. **Stats bar** adapts per selection using the DEX set from §N.3 (Price · 24h · Volume · Liquidity · FDV · Txns · Volatility). Fields missing from Gecko/Dex for a pool show `—`, never 0.
7. **HYPE** remains reachable as a pinned secondary entry (a "HYPE · PERP" chip in the market selector) since it uses the Hyperliquid feed rather than a pool; selecting it switches `source` to `'hl'` and the stats bar to the perp set.
8. **Rate-limit budget** when users click quickly: debounce selection 120 ms, one OHLCV call per selection (Gecko), never prefetch all 10; the edge proxy cache (§C.3) absorbs repeats.
9. **Tests**: select each of rows 1–10 → chart symbol/price/legend change, highlight moves, URL updates; reload with `?pool=` restores; rapid switching shows no stale candles from an older request (abort/ordering test); active row stays highlighted across the 60 s refresh and re-sorting.

---
## P. Decisions 2026-11-27 (latest) — HOLD, placeholder CA, brand folder, terminal on the homepage
**Status: HOLD. No scaffold, no files, no git until brand assets are in `brand/` and the user says go.**

### P.1 CA placeholder
- Single constant source `config/constants.ts` → `TOKEN_CA` from `VITE_TOKEN_CA`; empty means **placeholder mode**.
- Placeholder mode behaviour: navbar CA slot shows a 42-character fake-looking *layout fixture* only in dev builds (so the full-address width tests at 1366/1440 are real); in production placeholder mode the slot shows `CA · coming soon`, copy button disabled, tooltip "Contract address not published yet". The fixture is never a real or burn address and is never copyable.
- Data in placeholder mode: pinned row #1 and the default chart use a **labelled dev token** picked from GeckoTerminal `trending_pools` (badge "DEV PLACEHOLDER"). Never Ballast's CA. Swapping in the real CA = set one env var; everything (nav, pinned row, hero card, marquee, token card, DexScreener query) rebinds.

### P.2 Brand folder contract (`brand/`, user-supplied before build)
Expected: logo SVG (mark + wordmark, light/dark), favicon/app icon, OG image, palette (hex), font choice or confirmation of Geist, hero direction, voice/copy. Plan maps them as: `brand/logo*.svg` → `public/` + `components/nav/Logo`; palette → `styles/tokens.css` (token names stay `--k0…--w0`); fonts → `@fontsource` or `brand/fonts`; copy → `content/*.ts`. Build starts with an **asset audit** (checklist + gaps) before any code.

### P.3 Terminal visible on the homepage (not behind a button)
**Requirement:** visitors see the live candlestick chart and the connect-wallet panel on the landing page immediately, with no navigation.

Layout:
- Page order: Nav → **compact hero** (≈ 64–72 svh: headline, subtext, CTA, live market card) → marquee → **TERMINAL section (main section, `id="terminal"`)** → live strip → How it works → … → CTA → Footer.
- On 1440×900 / 1366×768 the top edge of the terminal section **peeks into the first viewport** (hero height chosen so ≥ 140px of chart/panel are visible above the fold) and the primary CTA scrolls to it ("Trade now ↓"), not to another route. Optional variant to test in design: hero and terminal merged — headline left column + chart right, panel below; decide with brand art.
- The embedded terminal = the **same `TerminalShell` component** as the full route, rendered in `variant="embedded"`: fixed height `clamp(560px, 78svh, 760px)`; grid `1fr 372px` (chart left, **Connect your wallet panel right**, with CONNECT / network label strip and the 3-step list); top bar with token, live price, stats cells; timeframe switcher + OHLC legend; **market board** as the bottom tab (default tab) so row-click chart switching and the active highlight (§O) work right on the homepage. Decisions/Account/Info tabs stay in the full route.
- `/terminal` remains as a **secondary** full-height route ("Expand ⤢" link in the embedded top bar) — not the only way in. Both share stores, so selection, timeframe and wallet state carry over.
- Tablet/mobile (≤1000px): stacked — chart (≈ 360px at 360–430 wide) → Connect panel → market board sheet trigger. Connect button also exposed as sticky bottom CTA while the terminal section is in view (hidden elsewhere).

Embedded-mode engineering concerns (these differ from the full-screen terminal):
1. **Scroll trapping**: lightweight-charts captures wheel/touch. In embedded mode set wheel-zoom off unless Ctrl/⌘ is held (or chart focused), disable vertical touch-drag scroll capture so the page keeps scrolling; show a one-time hint "Ctrl + scroll to zoom". Mark the chart and board scroller `data-lenis-prevent` where they must scroll themselves; keep Lenis for the rest of the page.
2. **Performance with two live visuals**: hero WebGL pauses when < 25% visible and the terminal section is in view; chart mounts immediately (it is above/near the fold) but data fetch starts at page load (not on scroll) so the first candles are ready on arrival; board polls only while the section is within 1 viewport of the screen or tab visible.
3. **Reveal choreography**: terminal section is *not* gated behind scroll-reveal (it must be there instantly); only its frame lines draw in (`.rule` scaleX 1.2s) on load, panels fade .8s staggered 80ms. Reduced motion → instant.
4. **Wallet in a page context**: ConnectKit modal must layer above nav (z-index above 30), scroll-lock handled with Lenis (stop/start on modal open), focus trap + return focus to the Connect button.
5. **Layout stability**: reserved height + skeletons (no CLS); chart `autoSize` with ResizeObserver; fonts preloaded.
6. **Single data layer**: one set of pollers/WS regardless of how many terminal instances exist (embedded + route never mounted together, but stores are module-level so remount is instant).
7. **SEO/a11y**: section has heading "Live market" (visually small), chart has `role="img"` with an `aria-label` summary updated every 30s (price, change), board is a listbox, all controls keyboard-reachable; reduced-motion rules from §I apply.

### P.4 File-plan deltas (additions to §J)
```
brand/                       # user-supplied, read-only input to the build
src/components/landing/TerminalSection.tsx     # wrapper: heading, frame, peek, "Expand" link
src/components/terminal/TerminalShell.tsx      # variant: 'embedded' | 'full'
src/components/terminal/useEmbeddedChartGuards.ts   # wheel/touch/scroll-trap rules
src/components/wallet/StickyConnectBar.tsx     # mobile bottom CTA
src/config/placeholder.ts                      # CA placeholder + dev-token fixture
e2e/homepage-terminal.spec.ts                  # chart + connect panel visible without scroll/click at 360/390/430/1366/1440
```
Acceptance additions: at 1366×768 and 1440×900 the terminal's top edge is visible without scrolling; at 360–430 the chart is reachable with one scroll swipe and page scroll is never trapped by the chart; Connect button works from the homepage with no navigation; switching a board row changes the chart in place.

---
## Q. Clarification 2026-11-27 — hero = headline left + Connect Wallet panel right (supersedes P.3)
**Still on HOLD.** Nothing built.

### Q.1 What changes
- **Homepage hero (two columns)**: left = headline, subtext, "Open terminal →" CTA (Ballast-style, masked-line reveal); **right = the Connect Wallet panel, visible on load**, no scroll or click: CONNECT / MAINNET label strip, "Connect your wallet." heading, one-sentence explainer, Connect wallet button, 3-step list (01 wallet shares its address · 02 sign one approval · 03 add funds/open a position or trade).
- **"Open terminal" → full terminal view** (route `/terminal`): live candlestick chart on the left + Connect Wallet panel on the right (+ top stats bar, timeframe switcher, OHLC legend, market board tabs, chart switching from §O).
- **The wallet panel therefore appears twice** (hero and terminal) by design.
- **Superseded from §P.3**: the embedded `TerminalSection` on the homepage, `variant="embedded"`, the scroll-trap guards, the "peek" layout, and the sticky mobile Connect bar. The homepage no longer contains a live chart unless re-requested (note: the earlier message asked for chart + panel on the homepage; this clarification replaces it — flag if a chart preview strip below the hero is still wanted). §P.1 (placeholder CA) and §P.2 (brand folder) still stand.

### Q.2 One component, two placements
- `ConnectPanel` is a single shared component with `placement: 'hero' | 'terminal'`. Same copy, same state machine, same ConnectKit custom button; only sizing differs (hero: card ≈ 400px wide, 1px `#272726` border, `--s1` surface, entrance fade .8s @ .75s like Ballast's readout; terminal: 372px side column, flush with the grid).
- **Wallet state is global** (wagmi store). Connect in the hero → the terminal opens already connected; disconnect anywhere updates both. No second approval prompt.
- **States (each visible in the hero panel too)**: disconnected → connecting ("Waiting for your wallet…", button disabled .35) → wrong network ("Switch to Elysium →", chain 99901) → connected (status square + `0x1234…abcd`, HYPE balance, token balance, **"Open terminal →"** replaces the 3-step list) → error line (rejected `4001`: "Cancelled in the wallet."; no provider: "No browser wallet found" + WalletConnect fallback). Transition between states uses the `swap` animation (.5s `--ease`, opacity + translateY 12px).
- Panel does **not** auto-prompt on page load; ConnectKit modal opens only on click.

### Q.3 Hero layout specifics
- Grid `minmax(0,1fr) 400px`, gap 40, bottom-aligned like Ballast (`align-items:end`, padding-bottom 56px); hero height `100svh`, min 640 — the 440px-ish panel fits inside the first screen at 1366×768 and 1440×900.
- The animated hero background (§H.1) spans behind both columns; panel gets a solid/blur backdrop (`rgba(16,16,16,.86)` + `blur(12px)`) so the background never reduces legibility; spotlight hover border applies to the panel.
- Right-hand "big number / live market card" from §H.2 moves out of the hero to the live strip + marquee directly under the hero (price, 24h, volume, liquidity of the active token).
- **Breakpoints**: ≥1000px two columns. ≤1000px stacked: headline → subtext → CTA → Connect panel (panel top edge lands inside the first viewport at 390×844 and 430×932; at 360×740 it peeks). Panel full width minus 2×16–18px gutters. Parallax and shader quality drop on mobile.
- 1366×768 budget check: nav 64 + hero content must fit 768; h1 two lines at `clamp(44px,7.4vw,128px)` ≈ 101px/line is tall → cap h1 at ~88px between 1000–1440 so left column text + CTA stay above the panel's bottom edge.

### Q.4 Terminal route (full view)
- Layout as in RESEARCH_PLAN §6 and §G: top bar (token + PERP/DEX badge, live price, 24h %, volume, liquidity/FDV or OI/funding, volatility), chart left with timeframe 1m–1d + OHLC legend + volume bars, **Connect Wallet panel right** (CONNECT · MAINNET strip, same component), bottom tabs with the **Markets board as default tab** (row click switches chart; active row highlighted).
- `/terminal` is full-height (`100dvh`, no page scroll) as in the reference; mobile: chart → panel → tabs stacked. A "← Home" mark/logo link in the top bar.
- After connect inside the terminal the right panel shows the connected/account view (content depends on the product answer, §M.1).

### Q.5 File-plan deltas (replace the §P.4 list)
```
src/components/wallet/ConnectPanel.tsx            # shared, placement prop
src/components/wallet/ConnectSteps.tsx            # 3-step list
src/components/landing/Hero.tsx                   # 2-col: copy+CTA | ConnectPanel
src/components/terminal/TerminalShell.tsx         # full variant only
src/pages/Terminal.tsx
e2e/hero-connect-panel.spec.ts                    # panel visible without scroll/click at 360/390/430/1366/1440; state sync hero↔terminal
e2e/open-terminal.spec.ts                         # CTA navigates; chart + panel visible; connected state persists
(removed: TerminalSection.tsx, useEmbeddedChartGuards.ts, StickyConnectBar.tsx, homepage-terminal.spec.ts)
brand/                                            # user-supplied
```
**Acceptance:** hero panel visible with no interaction at all five viewports; connecting in hero persists into `/terminal`; Open terminal opens chart-left / panel-right; no horizontal overflow; reduced-motion shows the panel instantly.

---
## R. Governing rule 2026-11-27 — same skeleton as ballast.finance, superior execution (overrides §H, §G, §P, §Q wherever they add structure)
**Still on HOLD. Nothing built.**
**Only four things change vs Ballast: brand (Levofit), copy (own words), colours (from `brand/` palette), and visual/motion quality. Layout, section order, grids, spacing, and component anatomy stay as measured in RESEARCH_PLAN §3–§6.**

### R.1 Skeleton to keep (1:1 with the reference)
**Homepage, in this exact order**
1. Fixed nav (64px): logo+wordmark · 5 links (How it works / [anchor 2] / [anchor 3] / The math / Docs) · price pill · Open terminal button · X icon · partner/social icon · CA slot.
2. **Hero**, 100vh, content bottom-aligned, two columns: **left** = 2-line headline + subtext + "Open terminal →" CTA; **right** = Connect Wallet panel (the one deliberate deviation from Ballast's big-number readout, per your instruction) with CONNECT/MAINNET strip, headline, button, 3 steps.
3. **Live strip** (4 cells, 1px dividers, alternating surfaces).
4. **01 How it works** — section header (`200px | 1fr`), interactive lab (viz 420px + controls 420px), 3-row principles list.
5. **02** record/anchor section — lead paragraph, bit-grid + hash split, chain ticker, 6-cell stats row, 4 facts.
6. **03** decision-model section — lead, case list + probability meter split, latency bar, 3 facts.
7. **04 The math** — 2×2 formula cards + SVG curve.
8. **CTA band** (inverted light) "Connect a wallet and try it" + button.
9. Footer (disclaimer left, 3 legal links right).
Subpages unchanged in structure: `/terminal`, `/docs`, `/terms`, `/privacy`, `/risk`.

**Terminal, same skeleton**: top bar (logo · view tabs · market selector with badge · price · 24H · Volume · Open interest/Liquidity · Funding/FDV · Volatility · Risk target · Funds button) → chart panel left (toolbar: 1m 5m 15m 1h 4h 1d, OHLC legend, key) → side panel right 372px (CONNECT · MAINNET strip; Connect your wallet; 3 steps; later Ticket/Position views) → bottom-left tabs panel 236px. Bottom tabs keep Ballast's four (DECISIONS · ACCOUNT · MODEL · RECORDS) with their column structure; the **Markets board is added as one extra tab (MARKETS), default-selected** — this is the only structural addition and it lives inside the existing tabs component, not a new region. Chart switching from §O and the active-row highlight work inside that tab. Drawer (Funds), Portfolio/Rewards/Advisor views follow only if the product needs them (§M.1).

### R.2 Items previously proposed that are now **removed** (they would invent structure)
Markets-preview landing section · FAQ · Roadmap · Security/Proof strip · Token/CA card section · separate full-width marquee bar under the nav · hero "live market card" · terminal embedded on the homepage · sticky mobile connect bar · 3-column footer redesign · extra "status footer" bar in the terminal · resizable bottom panel (keep fixed 236px) · new keyboard-shortcut layer.
**Kept, folded into the existing skeleton**: marquee/live ticker → rendered *inside the live strip* as a slim 28px scrolling line along the strip's lower edge (same section, same position; 4 cells unchanged) — if you want zero deviation, drop it and keep the 4 cells only; the Markets board (as a tab); CA slot in nav; Connect panel twice.

### R.3 Colour: role mapping so the brand palette drops in without touching layout
Ballast's tonal ramp has 12 roles; Levofit's `brand/` palette fills these slots (names stay as CSS tokens): `--k0` deepest panel · `--bg` page · `--s1/--s2/--s3` surfaces · `--line` hairline · `--g3/--g2/--g1` greys (disabled / caption / body-2) · `--w2` numerals · `--ink` primary text+button · `--w0` display white · inverted CTA band pair (bg + text) · chart-only up / down / leverage-line colours · one optional accent (Ballast uses blue only inside the shader and the anchor block). Contrast gate: every text/surface pair ≥ 4.5:1 (captions on `--s2` checked), chart up/down distinguishable for colour-blind users (plus ▲/▼ glyphs in badges — already in reference).

### R.4 Premium upgrade catalogue — same anatomy, better execution
**Typography (refinement, not redesign)**
- Same families unless the brand specifies otherwise; same sizes/clamps/tracking as measured, with: `font-optical-sizing:auto`, `text-wrap:balance` on h1/h2, `text-wrap:pretty` on paragraphs, `font-variant-numeric: tabular-nums` on every number, hanging punctuation, per-size tracking curve (display −.06em, 28px −.035em, 15px −.01em, mono caps +.08em) verified at 360/1440, mono zero/slashed-zero for addresses, widow/orphan control, correct typographic marks (→ × − ·), baseline-aligned unit suffix (`x`, `%`) at .4em.
- Variable-weight micro-motion: nav links and tabs shift wght 450→550 on hover/active (no layout shift: reserve width with a hidden bold clone), headline reveal splits by line *and* per-word mask with 30ms stagger.

**Motion system (replaces ad-hoc values, keeps the reference's feel)**
- Easing tokens: `--ease: cubic-bezier(.2,.8,.2,1)` (kept) · `--expo: cubic-bezier(.16,1,.3,1)` for reveals · `--spring` (kept) for toggles · `--snap: cubic-bezier(.3,0,0,1)` for state flips. Duration scale: 120 / 200 / 320 / 520 / 800 / 1200 ms; UI feedback ≤ 200ms, reveals 520–800ms, big draws 1200ms.
- One animation clock: motion `MotionConfig` + a CSS custom-property layer so reduced-motion flips everything at once.
- Everything transform/opacity/clip-path only (compositor), no layout-thrashing animations; `contain: paint` on cards; GPU budget respected.

**Per component**
| Component (same place, same size) | Reference behaviour | Levofit upgrade |
|---|---|---|
| Nav | blur on scroll | blur + hairline that *draws* in; active-section link gets a sliding indicator (shared layout); price pill digits roll (odometer) with up/down tint flash; hide-on-scroll-down/show-on-up optional off by default (keep fixed) |
| Buttons | colour swap, arrow +4px, scale .97 | magnetic pull (≤6px, pointer-proximity), moving sheen sweep on hover (clip-path, 600ms), arrow glides with spring, pressed state with inner shadow-less tonal shift, focus ring offset animates |
| Hero headline | line mask reveal | line mask + per-word stagger, subtle blur→sharp (filter 6px→0 over 700ms, disabled on low-end), letter-spacing settles from −.07em to −.06em |
| Hero background | binary matrix | brand-driven premium WebGL field (§H.1), volatility-coupled, pointer lens, adaptive quality, grain + vignette; poster fallback |
| Hero Connect panel | (Ballast: number readout) | border-beam (slow conic highlight orbiting the 1px border, 6s), spotlight under pointer, steps reveal sequentially (80ms), button states morph in place (width/label crossfade, no jump), connected state animates checkmark square + address typing-in |
| Live strip | tweened numbers | odometer digits, delta chips (▲▼) fade, micro-sparkline per cell (optional), shimmer-free skeletons |
| Section headers | fade up | caption counter ("01") counts, h2 line-by-line mask, `.rule` draws with `--expo` |
| Lab (explainer) | slider drives geometry | thumb magnetic snap to whole-leverage ticks with haptic-style tick marks and a value tooltip; liquidation line draws with trailing glow; shaded gap gradient animates; dimension bracket springs; numbers odometer; keyboard arrows step .1/1.0 |
| Principles rows | white sweep invert | sweep via clip-path with eased gradient edge, number caption slides, arrow appears at right, text colour interpolates (not snap), focus-visible parity |
| Record/anchor section | bit flip + hash diff | flips emit a soft ripple to neighbours, hash characters scramble-resolve (8-frame decode) instead of instant swap, chain ticker blocks slide with motion blur streak, anchored block pulses once |
| Decider section | list + meter | meter cells fill with stagger wave, number is odometer, UP/DOWN badge flips (rotateX 90°→0) , latency bar sweeps once on view |
| Math section | live formula cards | formulas reveal term-by-term, result counts, curve path draws (stroke-dashoffset 1.2s), target marker springs onto the curve, cursor scrub on curve shows live (L, d) readout |
| CTA band | inverted band | band enters via clip-path wipe from the bottom, button inherits magnetic + sheen |
| Footer | static | link underline draw, CA copy micro-toast |
| Terminal chart | LWC default feel | smooth last-candle transitions (animated high/low extension), new-bar slide-in, price-tag pulse on tick (tinted), crosshair label refined (mono, hairline, 1px), skeleton + fade on feed switch, legend digits tabular, toolbar active tab uses shared-layout underline |
| Segmented / switches / chips | spring thumb | shared-layout thumb with overshoot-limited spring, chip press ripple off (tonal), toggles with 120ms tick feedback |
| Market board rows | (new tab) | row flash on price change, active row left rule animates `scaleY`, sort caret rotates, row enter stagger on refresh limited to changed rows only |
| Wallet modal (ConnectKit) | n/a | themed to tokens (`customTheme`), radius 4px, hairlines, same fonts, entrance .32s `--expo`, scroll-lock via Lenis stop |
| Route change hero → terminal | hard nav | **View Transitions API**: the shared `ConnectPanel` gets `view-transition-name: connect` so it *morphs* from hero-right into terminal-right; logo and nav persist; fallback = cross-fade; skipped for reduced motion |
| Global | — | scroll progress bar (2px), Lenis smooth scroll on landing only, custom selection, refined scrollbars, focus ring `2px` offset 3px with .15s ease, cursor-aware spotlight on panels only (not on every card — keeps the Ballast restraint) |

**Restraint rules (so "premium" ≠ noisy)**: one hero effect, one accent motion per viewport; no parallax on text; no glow colours outside the brand palette; maximum two simultaneous looping animations on screen (hero field + one of marquee/border-beam/blink — the others pause when off-screen or when the pointer is idle); all loops pause on `visibilitychange`.

### R.5 Copy
All text written fresh in Levofit's voice (the structure of each block — caption, headline with muted second sentence, lead, 3–4 facts — is kept; wording, claims, partner names, numbers and formulas are not copied). The math section will use Levofit's own mechanics once the product (§M.1) is defined; if Levofit is not a leverage product, sections 01–04 keep their *form* (interactive lab → proof/record demo → decision demo → live-numbers math) with Levofit-specific content. This is the one place I need your answer before writing copy.

### R.6 Acceptance (visual parity + upgrade)
- Overlay test: Levofit at 1440×900 and 390×844 vs Ballast screenshots — section order, container widths, paddings, grid columns, heights match within ±2px; only colours/type/content differ.
- Motion audit: every animation listed has token duration/easing; reduced-motion run shows no transform-based motion; 60 fps on a mid-range laptop for landing, no long tasks > 50 ms during hero + scroll.
- Premium checklist signed against R.4 per component before launch.

---
## S. Addition 2026-11-27 — chart preview directly below the hero (the one approved addition to the Ballast skeleton)
**Still on HOLD. Nothing built.** Amends §R.1 and §R.2: the homepage order becomes **Nav → Hero (copy left / Connect panel right) → Chart preview → Live strip → 01 … 04 → CTA band → Footer**. The preview is the only inserted block; everything else keeps Ballast's order.

### S.1 What it is
A read-only, live candlestick **preview** of the active token (default = own token / dev placeholder, §P.1), in the same hairline-frame language as the terminal chart panel.
- Frame: full `.wrap` width (max 1320, 32px gutters), 1px `--line` border, `--k0` background, no radius, `border-top` shared with the hero's bottom line.
- Height: `clamp(360px, 52svh, 520px)` desktop; 280px ≤1000px (same as the terminal's mobile chart); never triggers horizontal overflow at 360/390/430.
- Contents (nothing more): slim 40px toolbar identical to the terminal's — token symbol + badge, live price (odometer), 24h %, timeframe switcher **1m 5m 15m 1h 4h 1d**, OHLC legend, key — then the chart with volume bars. Right end of the toolbar: **"Open terminal →"** text-button (secondary).
- No wallet panel here (it is in the hero), no tabs, no board. The market-board chart switching stays in the terminal; the preview always follows the global `activePool` store, so if a visitor picked a token earlier it shows that token.

### S.2 Behaviour
- **Same engine as the terminal**: the shared `ChartPanel` (lightweight-charts 5.3.0) with `mode="preview"`; same `CandleSource`, same pollers (5 s price, 15–30 s candles), same forward-fill and sub-penny formatting. One data layer; opening the terminal does not refetch from scratch (react-query cache + stores).
- **Interaction guards (page must keep scrolling)**: wheel zoom only with Ctrl/⌘ (one-time hint chip "Ctrl + scroll to zoom", fades after 3 s), pan by drag (mouse) and horizontal touch only, vertical touch passes through to the page, `data-lenis-prevent` not applied (the chart yields to page scroll). Pointer crosshair on hover/long-press.
- **Handoff**: "Open terminal →" (and a click on the chart's empty header) navigates to `/terminal` carrying `?pool=<id>&tf=<tf>`; the chart panel uses View Transition name `chart` so the preview visually expands into the terminal chart (the Connect panel uses `connect`; both morph together, fallback cross-fade, off for reduced motion).
- **Loading**: data fetch starts at page load (not on scroll) so candles are present when the visitor scrolls; skeleton (flat grid lines + pulsing last-price line, no shimmer) until first candles; error state keeps the frame and shows "Data delayed · retry".
- **Perf**: chart mounts once; paused data polling when the preview is > 1 viewport off-screen or the tab is hidden; hero shader pauses when the preview is ≥ 60 % visible; only one LWC instance on the page.
- **Reveal**: frame lines draw (1.2 s `--expo`), toolbar fades .8 s, chart fades in .8 s staggered 80 ms; reduced motion → instant. Premium extras from §R.4 (odometer price, animated last-candle extension, pulse on tick, shared-layout timeframe underline) apply.
- **Accessibility**: `role="img"` + `aria-label` updated every 30 s ("<symbol> $<price>, <+/-x%> 24h"), timeframe buttons are a `role="tablist"`, preview is skipped by tab order except for the toolbar controls and the link.

### S.3 File-plan deltas
```
src/components/landing/ChartPreview.tsx            # frame + toolbar + link, mode="preview"
src/components/terminal/ChartPanel.tsx             # shared; props: mode 'preview' | 'full'
src/components/terminal/useChartScrollGuards.ts    # wheel/touch rules for preview (replaces the removed embedded-guards idea, scoped to this one chart)
e2e/home-chart-preview.spec.ts                     # visible below hero at 360/390/430/1366/1440; page still scrolls over it; timeframe switch works; "Open terminal" carries pool+tf
```
Acceptance: preview shows live candles within 1.5 s of arrival, never traps page scroll (wheel and touch), timeframe changes update in place, terminal opens on the same token and timeframe, no CLS, no horizontal overflow.

---
## T. Product defined 2026-11-27 — Levofit = DeFi token launchpad + market analytics on Elysium. Sections 01–04 content (same form as Ballast)
**Still on HOLD. Nothing built. Brand assets pending.** This answers §M.1 and overrides every Ballast-specific *meaning* in earlier sections (leverage, agent, decisions, Jev, funding) while keeping all *structure*.

### T.0 Newly verified today (live calls) ✔
- GeckoTerminal OHLCV **works with Uniswap v4 32-byte pool ids** on Elysium (resolves risk in §L). Response `ohlcv_list` = `[unixSeconds, open, high, low, close, volume]`, **newest first** (must reverse for the chart), USD prices.
- GeckoTerminal `GET /networks/elysium/pools/{id}/trades` ✔ → per trade: `block_number`, `block_timestamp`, `tx_hash`, `tx_from_address`, `kind` (buy/sell), `from/to_token_address`, `from/to_token_amount`, `price_*_in_usd`. Powers the TRADES tab.
- GeckoTerminal `GET /networks/elysium/new_pools` ✔ → newest pools with price, FDV, 24h change, txns, `pool_created_at`. Powers the LAUNCHES tab (discovery of new tokens on the chain).
- Elysium RPC ✔: `eth_blockNumber`, `eth_gasPrice` (returned 0x1dcd6500 = 0.5 gwei), `eth_chainId` = 99901. Block rate can be measured client-side from two `eth_blockNumber` samples (same technique Ballast shows as "Block rate, measured").
- Sample pool on-chain facts: DEX = Uniswap **v4** (label), quote = native HYPE; DexScreener returns `liquidity.base/quote` (usable for the price-impact illustration in 01).

### T.1 Homepage — same order, new content
| # | Ballast block | Levofit block (same layout/anatomy) |
|---|---|---|
| nav | HOW IT WORKS · ELYSIUM · JEV · THE MATH · DOCS | **How it works · Elysium · The token · Roadmap · Docs**; price pill = **LEVO** price (placeholder token until CA); X icon; social icon; CA slot (placeholder mode §P.1) |
| hero | "Leverage that moves. / Mid-position." + connect panel right | Two-line headline (line 2 muted), subtext, **Open terminal →** left; **Connect Wallet panel right** |
| preview | (added §S) | Live chart preview of the active token |
| strip | HYPE mark · Volatility · Funding · Decider | **LEVO price · Volume 24h · Liquidity · Elysium block** (live; odometer; 4 cells) |
| 01 | How it works (lab + 3 rows) | **01 How it works** — buy/trade LEVO, track the market |
| 02 | Elysium (bit grid + hash, chain ticker, 6 stats, 4 facts) | **02 Elysium** — why this chain |
| 03 | The decider (Jev) | **03 The token** — LEVO tokenomics (placeholder) |
| 04 | The math | **04 Roadmap** — milestones (placeholder) |
| CTA band | "Connect a wallet and try it." | "Connect a wallet and see the market." (draft) |
| footer | disclaimer + Terms · Privacy · Risk | "Levofit. Built on Elysium. Tokens are volatile and can lose all value. Nothing here is financial advice." + Terms · Privacy · Risk Disclosure |

**Draft copy (placeholder, own words, to be tuned to brand voice)**
- Hero H1: line 1 **"Launch it."** / line 2 (muted) **"Read the market."** · Subtext: "Levofit is a token launchpad and market analytics platform on Elysium. Discover new tokens, watch live pools, and trade LEVO from one terminal." · CTA: "Open terminal →".
- Connect panel: caption `CONNECT` / `MAINNET`; H3 "Connect your wallet."; text "Connecting only shares your address. Nothing is signed until you trade."; steps: 01 Your wallet shares its address. · 02 Switch to Elysium if asked. · 03 See your balances, track pools, and trade. (Button states per §E/§Q.)

### T.2 Section 01 — How it works (buy/trade LEVO, track the market)
Form kept: caption `01 HOW IT WORKS`, h2 two sentences (second muted), **lab** (viz 420px | controls 420px, hairline frame), **3 rows** with hover invert.
- **h2 draft**: "Buy in one step. *Watch every move.*"
- **Lab = "Trade simulator" (price-impact illustration)** — same geometry as Ballast's liquidation lab: top **price line** (current price) fixed at y=64px; a second dashed line = **your average fill price**, which slides down as the slider increases; the shaded **gap** between the lines = price impact; dimension bracket + big `%` label = impact. Slider = trade size in HYPE (e.g. 0.1 → 100 HYPE, step 0.1; labelled "Drag the size"). Controls column: big number = size in HYPE; KV rows: **You pay** · **You receive (est.)** · **Price impact** · **Orders placed → "Fee"** (replaces Ballast's "Orders placed: None"). Math uses live `liquidity.base/quote` from DexScreener with a constant-product estimate; **labelled "Illustration — actual fills depend on the pool"** because Uniswap v4 concentrated liquidity is not x·y=k. All numbers odometer-tween (§R.4).
- **3 rows (caption `01/02/03`, h3, paragraph, hover invert)**: ① "Buy with HYPE." (swap HYPE for LEVO on Elysium) ② "Track every pool." (live candles, volume, liquidity for every token) ③ "Your keys, your tokens." (non-custodial; Levofit never holds funds). Copy final after brand voice.

### T.3 Section 02 — Elysium (why Elysium)
Form kept: caption, h2, lead paragraph (20px), **gfx box with 2-cell split** (left bits-style visual, right hash/verify cell, "Anchor it"-style button row), **chain ticker canvas (96px)**, **6-cell stats row**, **4 facts**.
- **h2 draft**: "Fast blocks, cheap fees. *Built for launches.*" · **Lead draft**: "Elysium is the chain Levofit lives on. Blocks are quick, gas is paid in HYPE, and every pool is one transaction away."
- ⚠ **Claims about Elysium must be checked against primary sources before copy is final** (Ballast's wording about "Kinetiq's Layer 2" is theirs; do not reuse unverified). Only measured/RPC facts are guaranteed: chain ID 99901, live block number, measured block rate, gas price (~0.5 gwei at capture), DEX = Uniswap v4 pools.
- **Left cell "Live blocks"** (replaces hash-flip demo structure-for-structure): header `LATEST BLOCKS` / `HOVER TO INSPECT`; monospace grid of the last ~200 block numbers rendered like Ballast's bit grid; each new block lights a cell; hover → block number, tx count, timestamp (RPC `eth_getBlockByNumber`, throttled).
- **Right cell "Verify a transaction"**: header `TRANSACTION CHECK` / status; input for a tx hash (monospace) → **read-only** `eth_getTransactionReceipt` → status Success/Failed, block, gas used, link to explorer (`https://elysium.kinetiq.xyz/tx/{hash}` ✔ pattern). Button "Check it" replaces "Anchor it". Pre-filled with the latest trade hash from the active pool (✔ from `/trades`) so it demos immediately.
- **Chain ticker canvas**: identical technique (16px squares, 30px step, speed = measured blocks/s ✔), blocks containing a trade on the active pool get tinted (needs `/trades` block numbers) — labelled "Blocks drawn at the measured rate".
- **6 stats**: Latest block · Block rate (measured) · Gas price (RPC) · Chain ID `99901` · Pools tracked (count from Gecko listings, ⚠ define) · Pool trades 24h (Dex `txns.h24` of the active token).
- **4 facts (placeholders pending verification)**: Fast and cheap · Native HYPE gas · Open liquidity (Uniswap v4) · Room to grow.

### T.4 Section 03 — The token (LEVO tokenomics, PLACEHOLDER)
Form kept: caption `03 THE TOKEN`, h2, lead, **gfx 2-cell split** (left selectable list of 5 items, right big number + meter + bar), 3 facts.
- **h2 draft**: "One token. *Clear numbers.*" · **Lead**: "LEVO is the token behind Levofit. This is how supply is planned to be shared." (placeholder).
- **Left cell "Allocation" (5 selectable rows, same hover/focus/click + auto-rotate 2600 ms as Ballast's case list)**: Liquidity · Community · Treasury · Team · Ecosystem — **percentages are placeholders**.
- **Right cell**: header `SHARE OF SUPPLY` / `PLACEHOLDER`; **big odometer %** + badge (replaces UP/DOWN badge with a category tag); **50-cell meter** (each cell = 2%, so any whole-even % fills exactly; Ballast's threshold line removed or reused as "cliff"); lower bar (Ballast's "one 6-second tick" sliver) = **Vesting timeline** sweep with `TBA` label.
- **3 facts**: Total supply · Fees/taxes · Liquidity lock — all `TBA`.
- **Guardrail**: all tokenomics numbers live in `content/tokenomics.placeholder.ts` flagged `placeholder:true`; the production build **fails CI if any placeholder remains** and the dev UI shows a `PLACEHOLDER` ribbon. Never ship invented numbers as real. Live market numbers (price, liquidity, holders) come from the APIs once the CA exists.

### T.5 Section 04 — Roadmap (milestones, PLACEHOLDER)
Form kept: caption `04 ROADMAP`, h2, **2×2 step-card grid** (1px gap lines) + **right plot panel (460px) with SVG**. Cards keep anatomy: caption (`PHASE 1`), h3, mono chip, paragraph, big result.
- **h2 draft**: "Where Levofit is going. *One phase at a time.*"
- **Cards (placeholders)**: Phase 1 **Terminal & token** (chip: `Live` / status) · Phase 2 **Market analytics** (pools, trades, new launches) · Phase 3 **Launchpad v1** (create & launch a token) · Phase 4 **Ecosystem** (integrations, tools). Chip = status keyword (`LIVE / NEXT / PLANNED`), big result = target window `TBA` — **no invented dates**.
- **Right plot**: SVG timeline path that **draws** (stroke-dashoffset 1.2 s) with four square markers (same 12px square marker as Ballast's curve) and a "you are here" marker; caption "Milestones are goals, not promises." replaces the curve footnote.
- Content in `content/roadmap.placeholder.ts` with the same CI guard.

### T.6 Terminal — same skeleton, Levofit semantics (replaces Ballast's agent tabs; amends §R.1)
- **Top bar** (same cells): logo · views (Trade · Portfolio · Launches? **keep Ballast's four view slots**: Trade · Portfolio · Launches · Docs↗; Advisor/Rewards slots omitted until needed) · market selector (symbol + `DEX` badge instead of `PERP`; menu = same data as board) · big price · `24H` · `VOLUME 24H` · `LIQUIDITY` · `FDV` · `TXNS 24H` · `VOLATILITY 1H` (7 cells = Ballast's 7) · right button: **"Wallet"** (replaces "Funds") opening the same 400px right drawer: balances (HYPE, LEVO), address copy, explorer link, "Get HYPE" link (TBD) — no deposit/withdraw (non-custodial).
- **Chart + side panel**: unchanged (§R.1). After connect, side panel **Ticket** = **Buy / Sell** segmented (same slide-thumb as Long/Short), amount input with 25/50/75/Max chips, **slippage chips 0.5/1/3/5%** (replace leverage chips), KV: You receive · Price impact · Min received · Network fee; CTA "Buy LEVO →" with the same **two-step confirm** box. Post-trade **"Your position"** view (balance, value, last tx) replaces the live-leverage view (no rail/knob; rail component reused as a **price-impact rail**, optional).
- **Execution path — decision needed (§T.8-1)**: in-app swap on Elysium Uniswap v4 (needs router/quoter contract addresses and testing — unverified) vs **deep-link to the DEX with prefilled pair** for v1. Plan default: **v1 = read-only analytics + wallet balances + deep-link trade; swap in phase 2** so the launch is not blocked by contract integration.
- **Bottom tabs (same grid forms)**: **MARKETS** (default) · **TRADES** (≙ DECISIONS: `Time · Side · Price · Amount · Wallet/tx`, from `/trades` ✔, buy ▲ white / sell ▼ grey badges, new rows slide in) · **LAUNCHES** (≙ RECORDS: `Launched · Token · Price path (sparkline) · Liquidity · Tx · View`, from `new_pools` ✔, expandable) · **ACCOUNT** (kv: address, network, HYPE balance, LEVO balance, status) · **INFO** (≙ MODEL: pool, DEX, fee tier ⚠, pool age, liquidity, FDV, links).
- **Market board** (§F) unchanged; row click switches chart (§O). Own-token row pinned = LEVO (placeholder until CA).
- **Data layer deltas**: drop Hyperliquid chart/perp feed (not a perp product); optional Hyperliquid REST allMids only to show HYPE/USD reference (HYPE is the quote asset ✔ `quote_token_price_usd`); add `geckoterminal.ts` → `trades()`, `newPools()`, `ohlcv()` (reverse order); `elysium.ts` → `blockNumber`, `gasPrice`, `getBlock`, `getReceipt`; `erc20.ts` via viem `balanceOf/decimals` (needs LEVO CA).
- Docs TOC (same layout, own content): Overview · How trading works · Elysium · LEVO token · Launchpad · Security · Risks.

### T.7 File-plan deltas
```
src/content/            hero.ts  how.ts  elysium.ts  tokenomics.placeholder.ts  roadmap.placeholder.ts  legal/ (needs counsel)
src/components/landing/ TradeLab.tsx (01)  LiveBlocks.tsx + TxCheck.tsx + ChainTicker.tsx (02)  AllocationList.tsx + ShareMeter.tsx + VestingBar.tsx (03)  RoadmapCards.tsx + RoadmapPath.tsx (04)
src/components/terminal/ BuySellTicket.tsx  PositionView.tsx  tabs/MarketsTab.tsx  TradesTab.tsx  LaunchesTab.tsx  AccountTab.tsx  InfoTab.tsx  WalletDrawer.tsx
src/data/               geckoterminal.ts (+trades,newPools)  elysium.ts (+receipt/block)  erc20.ts  priceImpact.ts (x·y illustration)
scripts/                check-placeholders.ts (CI guard)
e2e/                    trade-lab.spec  elysium-tx-check.spec  token-section.spec  roadmap.spec  trades-tab.spec  launches-tab.spec
```
Removed vs earlier files: agent/decision/model/records components, hyperliquid.ts (kept only if HYPE reference price is wanted), volatility-as-risk-target, liquidation.ts (replaced by priceImpact.ts).

### T.8 Open questions now (decisions that change work)
1. **Swap execution**: in-app (Uniswap v4 router on Elysium — need contract addresses and a quoter) or deep-link in v1? Recommendation: deep-link v1.
2. **Launchpad creation**: does Levofit have (or will it have) token-factory contracts? Until then "Launches" = discovery of new pools via Gecko and the 04 roadmap says Launchpad v1 is a future phase. Is that the intent?
3. **LEVO**: CA, decimals, pool/DEX, real supply and allocation (all placeholders until then).
4. **Elysium messaging**: which claims may we make (and sources)? Needed for section 02 copy.
5. **Legal**: a launchpad/token site needs reviewed Terms, Privacy, Risk Disclosure; I'll draft structure only.
6. Brand assets (logo, palette, fonts, hero direction, voice) → `brand/`.

---
## U. Decision 2026-11-27 — v1 trading = deep-link to the DEX (resolves §T.8-1)
**Still on HOLD. Nothing built.** No in-app swap, router, quoter, approvals or transaction signing in v1.

### U.1 What v1 wallet-connect is for
Read-only value: network check (Elysium 99901), HYPE and LEVO balances, "Your holding" view, tab pre-filtering, nicer CTA state. **No signatures, no transactions.** Hero/terminal Connect copy already says "Nothing is signed until you trade" → v1 wording becomes "Nothing is signed. Levofit only reads your balances." (copy to adjust).

### U.2 Where deep links appear
1. **Terminal side panel** (replaces the Buy/Sell ticket of §T.6 for v1): same Buy / Sell segmented control and size input with 25/50/75/Max chips (Max uses the wallet's HYPE balance when connected), live **estimate** rows (You receive · Price impact · Network fee estimate) computed from DexScreener liquidity — labelled "Estimate"; primary CTA **"Buy LEVO on {DEX} ↗"** (Sell → "Sell LEVO on {DEX} ↗"). Under the button: "Opens {host} in a new tab. Levofit never holds your funds." The two-step confirm box is kept as an *interstitial* (shows what will open: pair, side, host) → "Continue ↗" / "Cancel".
2. **Homepage**: Section 01 lab gets a secondary text link under the controls ("Trade on {DEX} ↗"); hero stays "Open terminal →" (no external link in the hero); CTA band stays internal (→ terminal).
3. **Board / Launches / Trades rows**: row action "Trade ↗" (icon button, keyboard reachable) opens that token on the DEX.
4. **Terminal toolbar** (preview and full): small "Trade ↗" link next to "Open terminal".

### U.3 Link construction
- Config: `TRADE_URL_TEMPLATE` (env) with tokens `{chain}`, `{tokenAddress}`, `{poolId}`, `{side}` plus `VIEW_URL_FALLBACK`.
- **Verified fallback ✔**: DexScreener returns a `url` per pair (`https://dexscreener.com/elysium/{pairAddress}`) — always available as a *view-only* destination.
- **Needs your input**: which swap UI to send traders to. The pools are Uniswap v4 (label ✔); whether an official/public swap frontend supports Elysium with prefilled token params is **unverified** here. Plan: choose the destination (e.g. the DEX's own interface, or an aggregator) and test the exact URL format; until then default = DexScreener pair page with a "View pool" label instead of "Buy ↗". Button label is generated from the destination (`{DEX}`), never hard-coded.
- Allowlist: only hosts in config are linkable (`rel="noopener noreferrer" target="_blank"`); template output validated with `new URL()` and `https:` only.
- **Privacy**: URLs contain only public token/pool identifiers, never the user's address, balances or amounts (no personal data in query strings).
- Placeholder mode (no CA): CTA disabled with tooltip "Contract address not published yet"; dev placeholder token links to its own pool for testing.

### U.4 "Your holding" view (replaces the live-position view in v1)
When connected and balance > 0: token symbol + big balance (odometer), USD value (balance × live price), % of supply ⚠ (needs total supply from `totalSupply()`), share of pool liquidity optional, link "View wallet on explorer ↗" and "Trade ↗". No average entry / PnL in v1 (would need per-address trade history; possible later from Gecko `/trades` filtered by `tx_from_address` — unverified coverage). When balance = 0: shows "You don't hold LEVO yet." + the Buy CTA.

### U.5 Edge cases
- Wrong network → "Switch to Elysium →" first (balances need the chain); the trade CTA still works without a wallet.
- Pop-up blockers: opened from a direct click handler (no async before `window.open`), fallback visible link.
- In-wallet mobile browsers and WalletConnect sessions: external links open in the current browser — acceptable; note in docs.
- Estimates disagree with the DEX → copy states "Estimate. Final amount is shown on {DEX}." Show price-impact warning chip above 5% impact.
- Stale price/liquidity (> 30 s) → estimate rows dim with "Data delayed".

### U.6 File-plan deltas (amends §T.7)
```
src/components/terminal/TradeLinkCard.tsx     # replaces BuySellTicket.tsx in v1
src/components/terminal/HoldingView.tsx       # replaces PositionView.tsx in v1
src/components/common/ExternalLinkConfirm.tsx # interstitial (what opens, host)
src/lib/tradeUrl.ts                           # template, allowlist, validation
src/data/priceImpact.ts                       # estimate only (kept)
e2e/trade-link.spec.ts                        # correct URL per side/token, new tab, no personal data in URL, disabled in placeholder mode
```
Phase 2 (not planned now): in-app swap = Uniswap v4 Universal Router + Quoter addresses on Elysium, Permit2 approvals, slippage/deadline handling, tx status toasts, simulation before send, security review. The `TradeLinkCard` is designed so the CTA can later swap behaviour without layout changes.

### U.7 Remaining open items
Destination DEX/swap UI and its URL format · LEVO CA/decimals/supply · launchpad factory contracts (Y/N) · Elysium claims + sources · legal text · brand assets in `brand/`.
