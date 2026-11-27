# Levofit — Reference Research & Implementation Plan
Reference: https://ballast.finance (captured 2026-11-27). Status: **research only, nothing built.** Waiting for brand assets.
Raw captures (HTML/CSS/JS/state JSON) are in the session scratchpad `...\scratchpad\ref\`; every value below was read from `style.css`, `app.js`, `terminal.js`, `index.html`, `terminal.html`.

## 0. What the reference actually is
- A **hand-written static site, no framework, no build step**: `index.html`, `style.css` (56 KB), `app.js` (32 KB), `ca.js`, plus `/terminal`, `/docs`, legal pages. Terminal adds `terminal.js` (48 KB) and a vendored `lwc.js` = **TradingView Lightweight Charts v4.2.3**.
- Backend is a separate server: `/api/state` polled every **1000 ms**, plus `/api/candles`, `/api/open`, `/api/close`, `/api/nudge`, `/api/auto`, `/api/leverage`, `/api/agent/new|approve|resume`, `/api/funds/*`, `/api/deposit/*`, `/api/advisor*`, `/api/rewards*`, `/api/records`, `/api/coin`, `/api/disconnect`.
- Wallet = raw `window.ethereum` (MetaMask-style EIP-1193). **No wallet library, no modal.**
- Design language: strictly monochrome, hairline borders, zero border-radius on most things, colour reserved for the chart.

## 1. Color palette (final cascade values; later `:root` block overrides the first)
| Token | Hex | Use |
|---|---|---|
| `--k0` | `#040404` | deepest: chart panel, footer, lab viz, gfx boxes |
| `--bg` | `#0a0a0a` | page background |
| `--s1` | `#101010` | surface 1 (strip, panels, side) |
| `--s2` | `#171716` | surface 2 (alt strip cells, inputs, pills) |
| `--s3` | `#1f1f1e` | surface 3 (active tab, gap gradient) |
| `--line` | `#272726` | all hairlines (the chart grid uses `#1c1c1b`/`#1f1f1e`) |
| `--g3` | `#3b3b39` | disabled text, inset button borders, thumb track |
| `--g2` | `#6f6f6b` | captions, muted text, second headline line |
| `--g1` | `#a6a6a2` | body secondary |
| `--w2` | `#cdcdc8` | numerals, readouts |
| `--ink` / `--hot` | `#f1f1ee` | primary text, buttons, selection bg |
| `--w0` | `#ffffff` | headline line 1, h2, key numbers |
| hero gradient | `radial-gradient(120% 90% at 85% 10%, #1a1a19 0%, #0a0a0a 55%, #040404 100%)` | |
| CTA band (inverted) | bg `#e9e9e5`, text `#0a0a0a`, em `#9a9a95`, caption `#6f6f6b`, btn `#0a0a0a`/`#f1f1ee`, btn hover `#3b3b39` | |
| Button hover | `#cdcdc8` (final), early value `#c9c9c5` | |
| Nav stuck | `rgba(16,16,16,.86)` + `blur(12px)` + border `--line` | |
| Code chip | `#161616` → `#1f1f1e` | |
| **Chart-only colour** | up `#22ab94`, down `#f23645`, leverage line `#f0b90b`, sea/anchor blue `#5b9dff` | UP/DOWN badges in Decisions tape also green/red |
| WebGL ship accent | deep `rgb(18,77,255)`→light `rgb(158,212,255)`, wake `rgb(89,158,255)` | hero shader only |
| Scrim | `rgba(0,0,0,.55)` | funds drawer |

## 2. Typography
- **Geist** 400/500/600/700 and **Geist Mono** 400/500, from Google Fonts with `display=swap`. Fallbacks: `"Helvetica Neue", Arial, sans-serif` / `ui-monospace, Consolas, monospace`.
- Body: 400 15px/1.5, antialiased. Terminal body: 13px.
- Headline tracking is aggressive and negative everywhere.

| Role | Spec |
|---|---|
| h1 hero | 700, `clamp(44px, 7.4vw, 128px)`, lh .92, ls **-.06em** |
| h2 | 700, `clamp(34px, 5vw, 76px)`, lh .98, ls -.05em, max-w 980px; `<em>` = muted `#6f6f6b` |
| Hero readout number | 700, `clamp(56px, 7vw, 112px)`, lh 1, ls -.06em; `small` = .4em |
| Lab big number | 700 96px (72px mobile), ls -.06em |
| Lab % label | 700 56px, ls -.05em |
| Terminal `.lev` | 700 120px (104 in side, 96 mobile), lh .9, ls -.07em |
| Judge probability `.jbig b` | 700 `clamp(72px, 9vw, 132px)`, lh .85, ls -.07em, tabular-nums |
| h3 row title | 600 28px/1.1, ls -.035em |
| mstep h3 | 600 19px/1.2, ls -.03em |
| `.mval` | 600 30px/1, ls -.04em |
| `.jlead` | 400 20px/1.45, ls -.015em, `#cdcdc8` |
| Hero paragraph | 17px, max-w 420px, `#a6a6a2` |
| `.cap` (caption) | Geist Mono 500 **11px**, ls .08em, UPPERCASE, `#6f6f6b` |
| Strip value | Mono 500 22px, ls -.02em |
| Nav links | 14px; price pill Mono 13px |
| Logo wordmark | 700 18px, ls -.04em (terminal 16px) |
| Button | 600 14px, ls -.01em |
| Docs body | 15px/1.65; h1 `clamp(40px,6vw,72px)`; h2 30px |

## 3. Layout & spacing
- Container `.wrap`: max-w **1320px**, padding **0 32px** (18px ≤1000px).
- Nav: fixed, height **64px**, gap 32px. Hero: **100vh**, min-h 640px, content bottom-aligned, `padding-bottom:56px`, 2-col grid `1fr auto`, gap 40.
- Live strip: 4 equal cols, cell padding 22/32, alternating `--s1`/`--s2`.
- Section padding **140px 0** (88px mobile). Section header grid `200px 1fr`, gap 32, margin-bottom 72.
- Lab: grid `1fr 420px`; viz height **420px** (320 mobile); control padding 32.
- Rows list: margin-top 96; row grid `200px 1fr 1fr`, gap 32, padding 30px 0.
- Math grid: `1fr / minmax(0,460px)`, gap 16; step cards 2×2, 1px gap lines, padding 22.
- Facts: 3 cols (4 on Elysium), gap 32, top border `#3b3b39`.
- CTA: padding 140/160. Footer: padding 28/48, 12px text.
- Radius: **4px** only on buttons/segmented/picks; everything else square (switch thumb, knob, badges all square).
- Breakpoint: single main one at **1000px**; secondary **560px** (nav compaction).
- Smooth scroll, `scroll-padding-top:72px`. `::selection` = ink on black.

## 4. Component catalogue (landing)
1. **Nav** — logo SVG (3 paths, 20px) + wordmark; links (How it works / Elysium / Jev / The math / Docs); live price pill (`HYPE $65.548`, tweened); primary button; X icon; third-party icon; **CA button** (copies address, label swaps to "Copied" for 1400ms). `stuck` class toggles at scrollY>30 (bg + blur + border, .3s).
2. **Hero** — WebGL2 canvas + 2-line mask-reveal headline + paragraph + button + big readout.
3. **Live strip** — mark price, 1h volatility, 1h funding, decider name.
4. **01 Explainer lab** — range slider 1–10x step .1; liquidation line, shaded gap, dimension bracket, % label all move.
5. **Rows list** (3 principles) — hover inversion.
6. **02 On-chain record** — 8-bit grid (hover-to-flip), live SHA-256 (Web Crypto), "Anchor it" demo button, block-ticker canvas, 6-cell stats row, 4 facts.
7. **03 Decision model** — 5 selectable cases, probability meter (50 cells), UP/DOWN badge, latency sliver, 3 facts.
8. **04 Math** — 4 formula cards with live values + SVG curve chart.
9. **CTA band** (light inverted), **Footer** (disclaimer + 3 legal links).
10. Subpages: Docs (sticky TOC, 13 sections, table/pre/arch-diagram styles), 3 legal pages.

## 5. Animation spec
**Easings:** `--ease: cubic-bezier(.2,.8,.2,1)`; `--spring: cubic-bezier(.3,1.4,.5,1)`.

| Effect | Trigger | Duration / easing / detail |
|---|---|---|
| Headline lines | page load | translateY(105%)→0, **1s ease**; line 2 delay **.1s**; each line `overflow:hidden` mask |
| Hero p / button / readout | load | opacity 0→1, **.8s linear**, delays **.45s / .6s / .75s** |
| `.fade` reveal | IntersectionObserver `threshold .12` | opacity+translateY(20px), **.8s ease**, stagger `(i%3)*.08s`; adds `.on`, never reverses |
| `.rule` | same IO | scaleX 0→1 origin left, 1.2s ease |
| Button | hover/active | bg .2s; arrow `translateX(4px)` .25s ease; active `scale(.97)` .15s |
| Nav links | hover | color .2s |
| Rows list | hover | `::before` scaleY 0→1 origin bottom .35s ease (white gradient `#fff→#cdcdc8` sweeps up), text turns `#000`, `padding-left:12px` |
| Range thumb | hover | `scale(1.2) rotate(45deg)` .2s **spring**; 20×20 square, `cursor:grab` |
| Lab viz | slider input | translate/scale/height transitions **.5s ease** (liquidation line, label, gap `scaleY(y/320)`, bracket height, % label centred at y/2−28) |
| Number tween | data change | rAF cubic-out `1-(1-k)^3`, **450 ms** (landing) / 400 ms (terminal); skipped for reduced motion |
| Segmented toggle | click | thumb translateX **.4s spring**; text colour .3s |
| Switch | toggle | thumb translateX(20px) .35s spring, track .3s |
| Market menu | click | `clip-path: inset(0 0 100% 0)→inset(0)` **.35s ease**; chevron rotates 180° .3s |
| Lev rail | live | fill width / knob left **.8s spring**; target tick .8s ease |
| Lev number flash | |Δlev|>.3 | colour → `#6f6f6b` for 900ms (`.4s` transition) |
| Autopilot-armed button | armed | 2px inset ring pulsing `#f1f1ee`↔`#6f6f6b`, 1s ease-in-out infinite |
| New log row | insert | `rowin` .7s ease: opacity 0, translateX(-16px), bg `#1f1f1e` → rest |
| Panel swap (connect↔ticket↔position) | view change | `swap` .5s ease: opacity 0 + translateY(12px) |
| Status pulse | live | square 7px, `blink` 2s infinite (opacity .35 at 50%) |
| Funds drawer | open | translateX(100%)→0 **.4s ease**; scrim opacity .3s |
| Hash/bit flip | pointer move over bit | flipped char flashes white instantly (`transition:none`), fades `.6s`/`1.1s`; "N of 64 characters changed" |
| Jev meter | case hover/click/focus | prob tween **520 ms** cubic-out; cells fill `n=round(p/2)` of 50; auto-cycle every **2600 ms** until user interacts |
| Chain canvas | in view | blocks scroll at *measured* blocks/sec × 30px step, 16px squares, rAF; anchored block turns `#5b9dff` with `ballast:v1:<hash8>…` label |
| Reduced motion | media query | all animation/transition → .01s; WebGL renders one frame only |

### Hero WebGL (the signature effect)
- WebGL2 fullscreen-triangle fragment shader, **no libraries**. Glyph atlas of "0" and "1" rendered from Geist Mono 500 at 7.5px into a 2-glyph texture; cell **5×8 CSS px** × dpr (capped at 2).
- Field = simplex-noise-warped sine ribbons; bit probability of "1" rises with brightness; each cell re-rolls ~1.8×/s (hash of `floor(t*1.8 + h*7)`).
- Cursor ripple: smoothed pointer (lerp .06), gaussian radius with radial sine; strength eases .06/frame.
- Edge fade toward bottom-left/top/bottom; per-ribbon grey tone; a silhouette sailing vessel in blue crosses the page (loops), rocks from pointer. **This silhouette is Ballast's brand mark — Levofit needs its own motif or none.**
- Wave amplitude is coupled to live market volatility (`tension = min(1, σ1h/0.02)`).

## 6. Terminal (`/terminal`) — full app shell
One screen, no page scroll (`body.app`, 100vh, flex column).
- **Top bar (52px, `--s1`)**: logo cell | views nav (Trade · Portfolio · Advisor[hidden unless eligible] · Rewards · Docs↗) with 2px white underline on active | **market selector** | stat cells | **Funds** button.
- **Market board = dropdown**, not a table: button shows `HYPE [PERP]` + chevron; menu (260px wide, max-h min(70vh,520px), scrolls) lists `COIN-USD` + live price right-aligned (mono, 60% opacity). Hover = invert (white bg, black text). 10 markets now: HYPE, BTC, ETH, SOL, ZEC, XRP, NEAR, DOGE, BNB, SUI. Disabled while a position is open. Price precision rule: ≥100→2dp, ≥10→3, ≥1→4, ≥.1→5, ≥.01→6, else 7.
- **Stat cells** (mono, alternating surfaces): big price 20px | 24h % (pos white / neg `#a6a6a2`) | Volume 24h (`$476.6M`, B/M abbreviations) | Open interest | Funding 1h (`+0.0013%`, 4dp) | Volatility 1h | Risk target (`10.0x`).
- **Chart panel**: toolbar 40px with timeframe buttons **1m 5m 15m 1h 4h 1d** (persist in `localStorage.tf`, default 5m), live OHLC legend with % in up/down colour, key (leverage = gold line, liquidation = red dashed). Lightweight Charts config: transparent bg, text `#6f6f6b`, Geist Mono 11px, grid `#1c1c1b`, borders `#272726`, crosshair `#3b3b39`, dual price scales (left = leverage 1–10x stepped gold line width 2; right = price), volume histogram at bottom 14% (green/red @ .35 alpha), candle colours `#22ab94/#f23645`, last price line `#a6a6a2`, right offset 6 bars, initial range last 140 bars. Overlays: LIQ price line (red, dashed, axis label), ENTRY line (grey, dotted), arrow markers for each UP/DOWN call with target leverage text. TradingView logo dimmed to .35 opacity.
- **Polling**: `/api/state` **every 1s**; candles refetch every **12s** (or when candle rolls over, throttled 2.5s); the forming candle is patched from live price between refetches; rewards poll 5s (refetch if >15s stale); advisor poll 4s (refetch if >8s stale).
- **Right side panel (372px)** swaps among three views with the `swap` animation:
  1. **Connect** — header caps "Connect · Mainnet"; h3 34px "Connect your wallet."; 3-step numbered list (`01/02/03`, mono 11px); primary button; status line.
  2. **Ticket** — Long/Short segmented (thumb slides, short thumb = `#a6a6a2`), Collateral USDC input (28–34px, underline turns white on focus) + 25/50/75/Max pick chips, Starting-leverage range + 1/3/5/10 chips, Leverage control Agentic/Manual segmented, Margin budget input, KV rows (Position size, Liquidation at, Size cap), inline error line, "fund prompt" box, primary CTA, then a **two-step confirm** box (white 1px inset border, Confirm / Cancel).
  3. **Live position** — header "Long HYPE $1,000" + "Next call 4s" countdown with a 1px progress bar under header; mode toggle; giant live leverage number; rail (1x…10x ticks, knob, target tick); Agentic box (call badge UP/DOWN/HOLD/WAIT, reason, probability meter with 50% centre tick, source+latency, tape of last 8 moves `5→6x`) or Manual box (slider step .5, margin delta, new liq, Apply, −1x/+1x); KV (Liquidation, Distance incl. "n moves", Entry, Margin in position, Unrealised PnL); Close position.
- **Autopilot box** (token-gated) above ticket; **Funds drawer** (400px, right); **Portfolio**, **Rewards**, **Advisor** full-page views (`.pfwrap` max 1100px).
- **Bottom tabs (236px)**: Decisions (grid `84 76 130 1fr auto`: time · call · leverage · reason · by) · Account · Model · Records (expandable rows, per-record verify button against Elysium RPC). Empty state centred muted copy.
- **Mobile terminal**: single column stack; order = chart (420px, 280 canvas) → side panels → decisions (320px); top bar wraps, stats become a full-width horizontally scrolling row (scrollbar hidden), selector full-width; log rows collapse to 3 cols; side panel un-sticks.

## 7. Connect-wallet flow — all states
Entry state appears when `conn.can_trade` is false.
| State | UI |
|---|---|
| Idle | Button "Connect wallet →" (cream `#f1f1ee`, 600 14px, 4px radius, arrow nudges 4px on hover) |
| No provider | `window.ethereum` missing → error line under button: "No browser wallet found in this browser." (verified live) |
| Awaiting connect | button `disabled` (opacity .35, pointer-events none) + "Waiting for your wallet..." |
| Awaiting signature | "Approve the signature in your wallet. It enables trading only, never withdrawals." |
| Registering | "Registering with Hyperliquid..." |
| Success | status clears; panel swaps to Ticket (`swap` anim); agent key saved in `localStorage['ballast.agent']` → silent re-resume on reload via `/api/agent/resume` |
| User rejected (code 4001) | "Cancelled in the wallet." |
| Other error | error message or "Could not connect." |
| Disconnect | link in Funds drawer + Portfolio button → clears storage, `/api/disconnect` |
Sequence: `eth_requestAccounts` → `eth_chainId` → POST `/api/agent/new` (server returns typed data) → `eth_signTypedData_v4` → POST `/api/agent/approve`. Landing page has **no** wallet button (only "Open terminal"). Funds drawer ("Deposit with wallet", spot→perp move, withdraw) uses the same pattern, with min 5 USDC and 0.20 USDC flat deposit fee.

## 8. Mobile differences (≤1000px; extra ≤560px)
- Nav: links and price pill hidden; button pushed right; at ≤560 button 13px/10×12 padding, icon buttons shrink, CA label hides its address (shows "CA" only).
- Hero grid 1 col, readout left-aligned. Strip 2×2 with borders recomputed. Section padding 88px; header grid 1 col, gap 12, margin 44.
- Lab: viz stacks over controls (320px tall), big number 72px. Rows 1 col, gap 8. Math: steps 1 col. Gfx splits 1 col with top border; stats 2 col; facts 1 col; bits grid 156px.
- Docs: TOC un-sticks into 2-col grid on top; arch diagram vertical.
- **Defects observed**: at 375px the landing page overflows horizontally (`scrollWidth 401`, CA chip clipped by the nav); on 375 wide the hero 2nd line was barely visible during load animation (just timing). Do not replicate the overflow.
- WebGL hero still renders on mobile (heavy; consider DPR cap/FPS cap).

## 9. Interactive effects checklist
Slider drives lab geometry · hover row-invert · square thumb rotates · hover-to-flip bits → SHA-256 diff highlights · Anchor-it demo pushes a marked block into the chain ticker · Jev case list hover/focus/click + auto-rotate · live numbers tween · nav blur on scroll · mask-reveal headline · cursor ripple + vessel in hero · CA copy feedback · market menu clip-path reveal · segmented spring thumb · two-step order confirm · funds drawer slide · log row slide-in · chart marker arrows · focus ring `2px solid #f1f1ee` offset 3px · `prefers-reduced-motion` support.

## 10. Implementation plan for Levofit (nothing created yet)
### Decision: stack
Ballast is vanilla JS; I recommend a typed port so the app half (terminal) is maintainable. Versions below were not installable-checked from here — **pin at scaffold time with `npm view <pkg> version` and verify**; only the ones marked ✔ were read from the reference.

| Concern | Choice |
|---|---|
| Build | Vite 5.x + TypeScript 5.x |
| UI | React 18 (or keep vanilla — see Open Questions) |
| Styling | Plain CSS with the exact token system (CSS variables, no Tailwind) — the design depends on hairlines and exact clamp() values |
| Fonts | Geist + Geist Mono via `@fontsource-variable/geist*` self-hosted (or Google Fonts as reference) ✔ weights 400–700 / 400–500 |
| Chart | **lightweight-charts 4.2.3** ✔ (v5 changes the series API; port later deliberately) |
| Wallet | EIP-1193 `window.ethereum` + `viem` for typed-data (matches reference; wagmi optional if multi-wallet is required) |
| Motion | CSS transitions + `IntersectionObserver` + rAF tween; no GSAP needed |
| Hero | Raw WebGL2, no three.js |
| Hash | `crypto.subtle` (native) |
| Backend | Not part of the design reference — see Open Questions |

### File tree
```
levofit/
  index.html            terminal.html   docs.html   terms|privacy|risk.html
  src/
    styles/ tokens.css  base.css  nav.css  hero.css  sections.css  terminal.css  docs.css  motion.css  responsive.css
    lib/    format.ts (usd, pxd/pxf, big)  tween.ts  api.ts (state poll, post)  wallet.ts  storage.ts
    landing/ Nav  Hero  HeroShader(.ts, .glsl)  LiveStrip  Explainer  PrincipleRows  AnchorSection(+BitGrid, HashView, ChainTicker)  DeciderSection(+CaseList, ProbMeter)  MathSection(+CurveSvg)  CtaBand  Footer  Reveal(IO)
    terminal/ TopBar  MarketSelect  StatCells  ChartPanel (lwc wrapper)  SidePanel(Connect | Ticket | LivePosition)  Segmented  PickChips  RangeInput  LevRail  AgentBox  ManualBox  ConfirmBox  BottomTabs(Decisions|Account|Model|Records)  FundsDrawer  Portfolio  Rewards  Advisor
    docs/   DocLayout  Toc  ArchDiagram
  public/ logo.svg  favicon  og image
```
### Build order
1. Tokens + base + type scale → 2. Nav/Footer/Reveal → 3. Hero (static, then shader) → 4. Live strip + data hook → 5. Explainer → 6. Remaining landing sections → 7. Terminal shell + chart → 8. Wallet/ticket/position states → 9. Funds drawer, portfolio, rewards → 10. Docs/legal → 11. Mobile pass, reduced-motion, a11y, perf.
Acceptance: pixel-compare at 1440 and 375 against reference screenshots; Lighthouse perf on landing with WebGL.

## 11. What must NOT be copied
Ballast name/logo/ship silhouette, "Elysium", "Jev"/TypeSafe, BALLAST token address, fomo.family link, all copy and docs text, and the "Our story" content. Levofit needs its own motif, copy, and marks. Layout, tokens, and interaction patterns are the reusable part.

## 12. Open questions (need your answer before building)
1. **What does Levofit actually do?** Ballast's terminal assumes a Hyperliquid margin-management product with a server. Is Levofit the same product, a different perps product, or marketing-site only?
2. Backend: build one, use an existing API, or mock `/api/state` for now?
3. Vanilla (faithful to reference) or Vite + React + TS?
4. Wallet scope: MetaMask-only like the reference, or multi-wallet (WalletConnect/RainbowKit)?
5. Does Levofit want the token-gated Advisor/Rewards pages, or landing + Trade only?
6. Hero: keep the binary-glyph wave concept (with a Levofit-specific motif) or something else once brand assets arrive?
7. Brand assets still needed: logo SVG, palette (stay monochrome?), font choice (Geist is OFL-licensed and free), tone of voice, domain `levofit.io` DNS/hosting.
