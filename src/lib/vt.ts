import { flushSync } from 'react-dom'
import type { NavigateFunction } from 'react-router-dom'
import { reduced } from '../components/Motion'

/** Route change that morphs shared panels (connect, chart) when the browser supports view transitions. */
export function vtNavigate(nav: NavigateFunction, to: string): void {
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown }
  if (d.startViewTransition && !reduced()) {
    d.startViewTransition(() => {
      flushSync(() => nav(to))
    })
  } else {
    nav(to)
  }
}
