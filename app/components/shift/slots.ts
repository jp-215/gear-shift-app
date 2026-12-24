import type { Gear } from '../../../shared/gears'

/** A place on the gate: `x` from the left column (-1) to the right (1), `y` from far (-1) to near (1). */
export type Point = { x: number; y: number }

const FAR = -1
const NEUTRAL = 0
const NEAR = 1

// The right column has only its near slot: Remix.
export const SLOTS: Record<Gear, Point> = {
  '1': { x: -1, y: FAR },
  '2': { x: -1, y: NEAR },
  '3': { x: 0, y: FAR },
  '4': { x: 0, y: NEAR },
  M: { x: 1, y: NEAR },
}

export const GEARS = Object.keys(SLOTS) as Gear[]

/** Where the stick rests with no gear: between the slots. */
export const REST: Point = { x: 0, y: NEUTRAL }

export const restOf = (gear: Gear | undefined) => (gear ? SLOTS[gear] : REST)

const NEUTRAL_BAND = 0.2
// How far the pointer must pull before the stick gives way: the detent's resistance.
export const DETENT = 0.3
const ENGAGE_AT = 0.6

const clamp = (n: number) => Math.min(1, Math.max(-1, n))

/** The stick holds still until the pointer has pulled past its detent, then trails the pointer by that much. */
export function friction(from: Point, to: Point): Point {
  const give = (now: number, aim: number) => {
    const d = aim - now
    if (Math.abs(d) <= DETENT) return now
    return aim - Math.sign(d) * DETENT
  }
  return { x: give(from.x, to.x), y: give(from.y, to.y) }
}

/** Where the stick goes when pulled towards `to`: along the slots, never across the plate. */
export function pull(from: Point, to: Point): Point {
  const side = Math.sign(from.y)
  if (side !== 0 && to.y * side > NEUTRAL_BAND) return { x: from.x, y: clamp(to.y) }
  if (Math.abs(to.y) <= NEUTRAL_BAND) return { x: clamp(to.x), y: NEUTRAL }
  // `+ 0` turns a rounded -0 into 0. A pull into the right column's far end stops at neutral.
  const x = Math.round(clamp(to.x)) + 0
  return { x, y: x === 1 && to.y < 0 ? NEUTRAL : clamp(to.y) }
}

/** The gear a released stick falls into, if it is far enough down a slot. */
export const gearAt = (at: Point) =>
  GEARS.find(gear => SLOTS[gear].x === at.x && SLOTS[gear].y * at.y >= ENGAGE_AT)

/** The corners the stick turns between two places. */
export function route(from: Point, to: Point): Point[] {
  if (from.x === to.x) return [from, to]
  return [from, { x: from.x, y: NEUTRAL }, { x: to.x, y: NEUTRAL }, to]
}

export function along(points: Point[], progress: number): Point {
  const lengths = points
    .slice(1)
    .map((p, i) => Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y))
  let left = lengths.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, progress))
  for (const [i, length] of lengths.entries()) {
    const a = points[i]!
    const b = points[i + 1]!
    if (left <= length && length > 0) {
      const t = left / length
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
    }
    left -= length
  }
  return points.at(-1)!
}
