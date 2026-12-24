import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { type Gear, gearOf, modelName } from '../shared/gears'
import type { SessionView } from '../shared/link'
import { Gate } from './Gate'
import { type Shifter, shifter } from './shifter'
import { gearAt, type Point, pull, REST, SLOTS } from './slots'
import { sounds } from './sounds'
import { Tach } from './Tach'
import { link, useLink } from './useLink'
import { useStick } from './useStick'

const MUTED = 'gear-shift:muted'
const SEARCH_MS = 5000

const restOf = (gear: Gear | undefined) => (gear ? SLOTS[gear] : REST)

function describe(state: Shifter, status: SessionView['status']) {
  if (state.pending && status === 'waiting') return 'Claude is asking you in the terminal'
  if (state.pending && status === 'busy') return 'Shifts when Claude is free…'
  if (state.pending === 'R') return 'Reversing…'
  if (state.pending) return `Shifting to ${modelName(state.pending)}…`
  if (state.note) return state.note
  if (state.previous) return `R rewinds, back to ${modelName(state.previous)}`
  return 'Drag the stick, or press 1–4'
}

export function App() {
  const { sessions, attached, hasEnded } = useLink()
  const [state, send] = useReducer(shifter, {})
  const [isMuted, setMuted] = useState(() => localStorage.getItem(MUTED) === 'yes')
  const [isHeld, setHeld] = useState(false)
  const [hasSearched, setSearched] = useState(false)
  const { at, here, place, travel } = useStick(REST)
  const isShifting = useRef(false)
  const attachedId = attached?.id
  const sessionGear = gearOf(attached?.model)

  useEffect(() => {
    const timer = setTimeout(() => setSearched(true), SEARCH_MS)
    return () => clearTimeout(timer)
  }, [])

  const play = useCallback(
    (sound: () => void) => {
      if (!isMuted) sound()
    },
    [isMuted],
  )

  const shift = useCallback(
    async (gear: Gear) => {
      if (isShifting.current || !attachedId) return
      if (gear === state.engaged) return travel(SLOTS[gear])
      isShifting.current = true
      send({ type: 'request', gear })
      try {
        await travel(SLOTS[gear])
        play(sounds.clunk)
        const target = gear === 'R' ? (state.previous ?? state.engaged) : gear
        if (!target) throw new Error('Nothing to go back to yet')
        const { isDone, message } = await link.shift(target, gear === 'R')
        if (!isDone) throw new Error(message || `${modelName(target)} did not engage`)
        if (gear === 'R') {
          await travel(SLOTS[target])
          play(sounds.clunk)
        }
        play(() => sounds.rev(Number(target)))
        send({ type: 'engaged', gear: target, note: gear === 'R' ? message : undefined })
      } catch (error) {
        play(sounds.grind)
        await travel(restOf(state.engaged))
        send({
          type: 'failed',
          problem: error instanceof Error ? error.message : 'That gear did not engage',
        })
      } finally {
        isShifting.current = false
      }
    },
    [attachedId, play, state.engaged, state.previous, travel],
  )

  // Another session, or none: start afresh from its model.
  const shownId = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (isHeld || state.pending) return
    if (shownId.current !== attachedId) {
      shownId.current = attachedId
      send({ type: 'attach', gear: sessionGear })
    } else if (sessionGear !== state.engaged) {
      send({ type: 'sync', gear: sessionGear })
    } else return
    void travel(restOf(sessionGear))
  }, [attachedId, sessionGear, isHeld, state.pending, state.engaged, travel])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.target instanceof HTMLSelectElement) return
      const key = event.key.toUpperCase()
      if (key in SLOTS) void shift(key as Gear)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [shift])

  const grab = () => {
    if (isShifting.current || !attachedId) return false
    setHeld(true)
    place(here.current)
    return true
  }
  const drag = (to: Point) => place(pull(here.current, to))
  const release = () => {
    setHeld(false)
    const gear = gearAt(here.current)
    if (gear) void shift(gear)
    else void travel(restOf(state.engaged))
  }

  const toggleMute = () => {
    localStorage.setItem(MUTED, isMuted ? 'no' : 'yes')
    setMuted(!isMuted)
  }

  const status = attached
    ? describe(state, attached.status)
    : hasEnded
      ? 'Session closed. Engine off.'
      : hasSearched
        ? 'No engine found. Still looking…'
        : 'Looking for a Claude Code session…'

  return (
    <main className="console">
      <header>
        <button type="button" onClick={toggleMute} aria-pressed={isMuted}>
          {isMuted ? 'Sound off' : 'Sound on'}
        </button>
        <button type="button" onClick={() => window.close()}>
          Close
        </button>
      </header>
      <Tach gear={state.engaged} model={attached?.model} isShifting={state.pending !== undefined} />
      <p className={state.isProblem ? 'status problem' : 'status'} role="status" title={status}>
        {status}
      </p>
      <Gate
        at={at}
        engaged={state.engaged}
        isDisabled={!attached}
        isHeld={isHeld}
        onGrab={grab}
        onDrag={drag}
        onRelease={release}
        onPick={gear => void shift(gear)}
      />
      {attached ? (
        <div className="link">
          Driving{' '}
          {sessions.length > 1 ? (
            <select
              aria-label="Session"
              value={attached.id}
              disabled={state.pending !== undefined}
              onChange={event => void link.attach(event.target.value)}
            >
              {sessions.map(({ id, folder }) => (
                <option key={id} value={id}>
                  {folder} ({id.slice(0, 4)})
                </option>
              ))}
            </select>
          ) : (
            attached.folder
          )}
          <small>New sessions will also start in the gear you pick</small>
        </div>
      ) : (
        !hasEnded && (
          <div className="link">
            Session already open? Type <code>/reload-plugins</code> in it
            <small>
              First time: run <code>npm run connect</code> in this project
            </small>
          </div>
        )
      )}
    </main>
  )
}
