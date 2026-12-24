import { useCallback, useEffect, useRef, useState } from 'react'
import type { ForwardGear } from '../../shared/gears'
import { powerOf, startRace, step, type Controls, type Race } from '../sim/race'
import { TRACK } from '../sim/track'

/** The longest step the race takes at once, in seconds: a slow frame must not skip a corner. */
const LONGEST_STEP = 0.05
const NONE: Controls = { push: false, brake: false }
/** W and S, and the arrow keys. */
const KEYS: Record<string, keyof Controls> = {
  w: 'push',
  W: 'push',
  ArrowUp: 'push',
  s: 'brake',
  S: 'brake',
  ArrowDown: 'brake',
}

/**
 * Runs the race a frame at a time. The pedals, and W/S or the arrows, drive the player's car.
 *
 * @param {ForwardGear | undefined} model the model in the gear the stick is in
 */
export function useRace(model: ForwardGear | undefined) {
  const [race, setRace] = useState<Race>(() => startRace())
  const [held, setHeld] = useState<Controls>(NONE)
  const controls = useRef<Controls>(NONE)
  const power = useRef(powerOf(model))

  useEffect(() => {
    power.current = powerOf(model)
  }, [model])

  const press = useCallback((name: keyof Controls, isDown: boolean) => {
    controls.current = { ...controls.current, [name]: isDown }
    setHeld(controls.current)
  }, [])

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(LONGEST_STEP, (now - last) / 1000)
      last = now
      setRace(prev => step(prev, TRACK, controls.current, power.current, dt))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent, isDown: boolean) => {
      const name: keyof Controls | undefined = KEYS[event.key]
      const target = event.target instanceof Element ? event.target : null
      if (!name || target?.closest('input, textarea, select')) return
      event.preventDefault()
      press(name, isDown)
    }
    const down = (event: KeyboardEvent) => onKey(event, true)
    const up = (event: KeyboardEvent) => onKey(event, false)
    const lose = () => {
      controls.current = NONE
      setHeld(NONE)
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', lose)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', lose)
    }
  }, [press])

  return { race, held, press }
}
