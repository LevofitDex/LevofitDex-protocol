import { useEffect, useRef, useState } from 'react'

export const reduced = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Reveals children when they scroll into view; --i staggers siblings. */
export function useReveal(): void {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (reduced() || !('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add('in')
            io.unobserve(en.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
}

/** Pointer-follow spotlight on any .spot element. */
export function useSpotlight(): void {
  useEffect(() => {
    if (reduced()) return
    const onMove = (e: PointerEvent) => {
      const t = (e.target as HTMLElement | null)?.closest?.('.spot') as HTMLElement | null
      if (!t) return
      const r = t.getBoundingClientRect()
      t.style.setProperty('--mx', `${e.clientX - r.left}px`)
      t.style.setProperty('--my', `${e.clientY - r.top}px`)
    }
    document.addEventListener('pointermove', onMove, { passive: true })
    return () => document.removeEventListener('pointermove', onMove)
  }, [])
}

/** Fixed progress bar driven by scroll position. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const upd = () => {
      raf = 0
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      const p = max > 0 ? Math.min(1, h.scrollTop / max) : 0
      if (ref.current) ref.current.style.transform = `scaleX(${p})`
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(upd)
    }
    upd()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <div className="progress" aria-hidden="true">
      <div ref={ref} className="progress-bar" />
    </div>
  )
}

/** Hero parallax: layers move at different depths as the pointer and scroll move. */
export function useParallax(ref: React.RefObject<HTMLElement>): void {
  useEffect(() => {
    const el = ref.current
    if (!el || reduced()) return
    let px = 0
    let py = 0
    let sy = 0
    let raf = 0
    const apply = () => {
      raf = 0
      el.style.setProperty('--px', String(px))
      el.style.setProperty('--py', String(py))
      el.style.setProperty('--sy', String(sy))
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      px = ((e.clientX - r.left) / r.width - 0.5) * 2
      py = ((e.clientY - r.top) / r.height - 0.5) * 2
      queue()
    }
    const onScroll = () => {
      sy = Math.min(1, window.scrollY / 600)
      queue()
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [ref])
}

/** Counts toward a value; flashes up or down when the value changes later. */
export function CountUp({
  value,
  format,
  className = '',
}: {
  value: number | null
  format: (n: number | null) => string
  className?: string
}) {
  const [shown, setShown] = useState<number | null>(value)
  const [flash, setFlash] = useState<'' | 'tick-up' | 'tick-down'>('')
  const prev = useRef<number | null>(null)
  const raf = useRef(0)

  useEffect(() => {
    const from = prev.current
    prev.current = value
    if (value == null) {
      setShown(null)
      return
    }
    if (from != null && from !== value) {
      setFlash(value > from ? 'tick-up' : 'tick-down')
      const t = window.setTimeout(() => setFlash(''), 950)
      if (reduced()) {
        setShown(value)
        return () => window.clearTimeout(t)
      }
    }
    if (reduced() || from === value) {
      setShown(value)
      return
    }
    const start = performance.now()
    const a = from ?? 0
    const dur = 900
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / dur)
      const e = 1 - Math.pow(1 - k, 4)
      setShown(a + (value - a) * e)
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [value])

  return <span className={`${className} ${flash}`.trim()}>{format(shown)}</span>
}
