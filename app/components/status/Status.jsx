import { useEffect, useState } from 'react'
import { modelName } from '../../../shared/gears'
import './Status.css'

/** @import { SessionView } from '../../../shared/link' */
/** @import { Shifter } from '../../hooks/shifter' */

const SEARCH_MS = 5000

/**
 * @param {Shifter} state
 * @param {SessionView} session
 */
function describe(state, { status, remix }) {
  const isWorking = state.isRemix && remix?.status === 'working'
  if ((state.pending || isWorking) && status === 'waiting') return 'Claude is asking you in the terminal'
  if (state.pending === 'M') return 'Shifting to Remix…'
  if (state.pending && status === 'busy') return 'Shifts when Claude is free…'
  if (state.pending === 'R') return 'Reversing…'
  if (state.pending) return `Shifting to ${modelName(state.pending)}…`
  if (state.note) return state.note
  if (state.isRemix) return isWorking ? 'The team is working' : 'Brief the team in the chat'
  if (state.previous) return `R rewinds, back to ${modelName(state.previous)}`
  return 'Drag the stick, or press 1–4'
}

/**
 * The readout over the track: the model, what is going on, and the sound and close buttons.
 *
 * @param {{
 *   state: Shifter
 *   attached?: SessionView
 *   hasEnded: boolean
 *   isMuted: boolean
 *   onToggleMute: () => void
 *   onClose: () => void
 * }} props
 */
export function Status({ state, attached, hasEnded, isMuted, onToggleMute, onClose }) {
  const [hasSearched, setSearched] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSearched(true), SEARCH_MS)
    return () => clearTimeout(timer)
  }, [])

  const model = state.engaged ? modelName(state.engaged) : (attached?.model ?? 'No engine')
  const text = attached
    ? describe(state, attached)
    : hasEnded
      ? 'Session closed. Engine off.'
      : hasSearched
        ? 'No engine found. Still looking…'
        : 'Looking for a Claude Code session…'
  return (
    <div className="status solid">
      <button
        type="button"
        aria-label={isMuted ? 'Turn sound on' : 'Turn sound off'}
        onClick={onToggleMute}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 8v4h3l4 3.5v-11L6 8z" />
          <path d={isMuted ? 'M13 8l4 4M17 8l-4 4' : 'M13 7.5a4 4 0 0 1 0 5M15.3 5.2a7 7 0 0 1 0 9.6'} />
        </svg>
      </button>
      <div>
        <strong>{state.isRemix ? `Remix on ${model}` : model}</strong>
        <p className={state.isProblem ? 'problem' : undefined} role="status" title={text}>
          {text}
        </p>
      </div>
      <button type="button" aria-label="Close Gear Shift" onClick={onClose}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5 5l10 10M15 5L5 15" />
        </svg>
      </button>
    </div>
  )
}
