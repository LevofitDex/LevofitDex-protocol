export function fmtUsd(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return '—'
  if (n >= 1_000_000_000) return `$${(n / 1e9).toFixed(2)}B`
  if (n >= 1_000_000) return `$${(n / 1e6).toFixed(2)}M`
  if (n >= 10_000) return `$${(n / 1e3).toFixed(1)}K`
  return `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']
const subscript = (n: number) =>
  String(n)
    .split('')
    .map((d) => SUB[+d])
    .join('')

/** Price without currency sign. Tiny prices compress leading zeros: 0.0₅7470 */
export function priceText(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return '—'
  const a = Math.abs(n)
  if (a >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (a >= 100) return n.toFixed(2)
  if (a >= 10) return n.toFixed(3)
  if (a >= 1) return n.toFixed(4)
  if (a >= 0.1) return n.toFixed(5)
  if (a >= 0.01) return n.toFixed(6)
  if (a === 0) return '0'
  const s = a.toFixed(18)
  const m = s.match(/^0\.(0+)([1-9]\d{0,3})/)
  if (!m) return n.toPrecision(4)
  const zeros = m[1].length
  if (zeros < 4) return (n < 0 ? '-' : '') + `0.${m[1]}${m[2]}`
  return (n < 0 ? '-' : '') + `0.0${subscript(zeros)}${m[2]}`
}

export const fmtPrice = (n: number | null | undefined): string => (n == null || !isFinite(n) ? '—' : `$${priceText(n)}`)

export function fmtPct(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return '—'
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}%`
}

export function fmtNum(n: number | null | undefined, d = 0): string {
  if (n == null || !isFinite(n)) return '—'
  return n.toLocaleString('en-US', { maximumFractionDigits: d })
}

export const shortHex = (a: string): string => `${a.slice(0, 6)}…${a.slice(-4)}`

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}
