type Opener = () => void

let opener: Opener | null = null
let pendingOpen = false
let requested = false
const listeners = new Set<() => void>()

/** Fetch the wallet chunk ahead of the click. */
export function preloadWalletHost(): void {
  void import('./WalletHost')
}

export function requestWalletHost(): void {
  if (requested) return
  requested = true
  listeners.forEach((l) => l())
}

export function isWalletHostRequested(): boolean {
  return requested
}

export function onWalletHostRequested(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

/** The host registers its modal opener once mounted; a click made before that is replayed. */
export function registerWalletOpener(fn: Opener | null): void {
  opener = fn
  if (fn && pendingOpen) {
    pendingOpen = false
    fn()
  }
}

export function openWalletModal(): void {
  requestWalletHost()
  if (opener) opener()
  else pendingOpen = true
}
