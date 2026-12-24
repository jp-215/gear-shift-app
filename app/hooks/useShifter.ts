import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { type Gear, gearOf, modelName } from '../../shared/gears'
import type { SessionView } from '../../shared/link'
import { friction, gearAt, type Point, pull, REST, restOf, SLOTS } from '../components/shift/slots'
import { session } from '../services/session'
import { sounds } from '../services/sounds'
import { shifter, slotOf } from './shifter'
import { useStick } from './useStick'

/** Moves the stick, shifts the session, and keeps the two in step. */
export function useShifter(attached: SessionView | undefined, play: (sound: () => void) => void) {
  const [state, send] = useReducer(shifter, {})
  const [isHeld, setHeld] = useState(false)
  const { at, here, place, travel } = useStick(REST)
  const isShifting = useRef(false)
  const attachedId = attached?.id
  const sessionGear = gearOf(attached?.model)
  const slot = slotOf(state)

  const shift = useCallback(
    async (gear: Gear) => {
      if (isShifting.current || !attachedId) return
      if (gear === slot) return travel(SLOTS[gear])
      isShifting.current = true
      send({ type: 'request', gear })
      try {
        await travel(SLOTS[gear])
        play(sounds.clunk)
        if (gear === 'M') return send({ type: 'remix' })
        // Leaving Remix for the model it already uses: nothing to ask Claude.
        if (state.isRemix && gear === state.engaged) {
          await travel(restOf(gear))
          return send({ type: 'engaged', gear })
        }
        const { isDone, message } = await session.shift(gear)
        if (!isDone) throw new Error(message || `${modelName(gear)} did not engage`)
        play(() => sounds.rev(Number(gear)))
        send({ type: 'engaged', gear })
      } catch (error) {
        play(sounds.grind)
        await travel(restOf(slot))
        send({
          type: 'failed',
          problem: error instanceof Error ? error.message : 'That gear did not engage',
        })
      } finally {
        isShifting.current = false
      }
    },
    [attachedId, play, slot, state.engaged, state.isRemix, travel],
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
      if (state.isRemix) return
    } else return
    void travel(restOf(sessionGear))
  }, [attachedId, sessionGear, isHeld, state.pending, state.engaged, state.isRemix, travel])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      // Letters typed into the chat are words, not gears.
      if (event.target instanceof Element && event.target.closest('select, textarea')) return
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
  const drag = (to: Point) => place(pull(here.current, friction(here.current, to)))
  const release = () => {
    setHeld(false)
    const gear = gearAt(here.current)
    if (gear) void shift(gear)
    else void travel(restOf(slot))
  }

  return { state, slot, at, isHeld, shift, grab, drag, release }
}
