import { useEffect, useRef, useState } from 'react'
import { caGate } from '../config/register'
import { copyText } from '../lib/format'

/**
 * Contract slot in the top navbar. Two live branches:
 * stated -> full address, click to copy, with feedback
 * absent -> "CA · coming soon", inert
 */
export default function CaSlot() {
  const gate = caGate()
  const [done, setDone] = useState<'idle' | 'ok' | 'fail'>('idle')
  const t = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(t.current), [])

  if (gate.mode === 'absent') {
    return (
      <div className="ca ca-off" title="CA not published yet">
        <span className="ca-k">CA</span>
        <span className="ca-dot" aria-hidden="true">
          ·
        </span>
        <span className="ca-v ca-v-off">coming soon</span>
      </div>
    )
  }

  const onCopy = async () => {
    const ok = await copyText(gate.address)
    setDone(ok ? 'ok' : 'fail')
    window.clearTimeout(t.current)
    t.current = window.setTimeout(() => setDone('idle'), 1400)
  }

  return (
    <button
      type="button"
      className={`ca ca-on${done === 'ok' ? ' is-copied' : ''}`}
      onClick={onCopy}
      title={gate.address}
      aria-label={`CA ${gate.address}. Click to copy.`}
    >
      <span className="ca-k">CA</span>
      <span className="ca-v">{gate.address}</span>
      <span className="ca-act" aria-live="polite">
        {done === 'ok' ? 'Copied' : done === 'fail' ? 'Press Ctrl+C' : 'Copy'}
      </span>
    </button>
  )
}
