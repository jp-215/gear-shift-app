import { useEffect, useState } from 'react'
import { modelName } from '../../../shared/gears'
import './Status.css'

/** @import { SessionView } from '../../../shared/link' */
/** @import { Shifter } from '../../hooks/shifter' */

const SEARCH_MS = 5000

/**
 * @param {Shifter} state
 * @param {SessionView['status']} status
 */
function describe(state, status) {
  if (state.pending && status === 'waiting') return 'Claude is asking you in the terminal'
  if (state.pending && status === 'busy') return 'Shifts when Claude is free…'
  if (state.pending === 'R') return 'Reversing…'
  if (state.pending) return `Shifting to ${modelName(state.pending)}…`
  if (state.note) return state.note
  if (state.previous) return `R rewinds, back to ${modelName(state.previous)}`
  return 'Drag the stick, or press 1–4'
}

/** @param {{ state: Shifter, attached?: SessionView, hasEnded: boolean }} props */
export function Status({ state, attached, hasEnded }) {
  const [hasSearched, setSearched] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSearched(true), SEARCH_MS)
    return () => clearTimeout(timer)
  }, [])

  const text = attached
    ? describe(state, attached.status)
    : hasEnded
      ? 'Session closed. Engine off.'
      : hasSearched
        ? 'No engine found. Still looking…'
        : 'Looking for a Claude Code session…'
  return (
    <p className={state.isProblem ? 'status problem' : 'status'} role="status" title={text}>
      {text}
    </p>
  )
}
