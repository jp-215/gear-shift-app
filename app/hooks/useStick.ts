import { useCallback, useEffect, useRef, useState } from 'react'
import { along, type Point, route } from '../components/shift/slots'

// One slot's length, from neutral to its end.
const MS_PER_THROW = 130

/** The stick's place on the gate, and moving it there along the slots. */
export function useStick(start: Point) {
  const [at, setAt] = useState(start)
  const here = useRef(start)
  const frame = useRef(0)

  const place = useCallback((point: Point) => {
    cancelAnimationFrame(frame.current)
    here.current = point
    setAt(point)
  }, [])

  /** Resolves on arrival; never does if the stick is grabbed on the way. */
  const travel = useCallback(
    (to: Point) =>
      new Promise<void>(arrived => {
        cancelAnimationFrame(frame.current)
        const path = route(here.current, to)
        const length = path
          .slice(1)
          .reduce((sum, p, i) => sum + Math.hypot(p.x - path[i]!.x, p.y - path[i]!.y), 0)
        const isInstant =
          length === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches
        if (isInstant) {
          place(to)
          return arrived()
        }
        const began = performance.now()
        const step = (now: number) => {
          const t = Math.min(1, Math.max(0, (now - began) / (length * MS_PER_THROW)))
          here.current = along(path, t * t * (3 - 2 * t))
          setAt(here.current)
          if (t < 1) frame.current = requestAnimationFrame(step)
          else arrived()
        }
        frame.current = requestAnimationFrame(step)
      }),
    [place],
  )

  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return { at, here, place, travel }
}
