import type { Gear } from '../../../shared/gears'

export type Point = { x: number; y: number }

export const COLUMNS = [62, 144, 226] as const
export const TOP = 98
export const NEUTRAL = 164
export const BOTTOM = 230

export const SLOTS: Record<Gear, Point> = {
  '1': { x: COLUMNS[0], y: TOP },
  '2': { x: COLUMNS[0], y: BOTTOM },
  '3': { x: COLUMNS[1], y: TOP },
  '4': { x: COLUMNS[1], y: BOTTOM },
  R: { x: COLUMNS[2], y: BOTTOM },
}

export const GEARS = Object.keys(SLOTS) as Gear[]

/** Where the stick rests with no gear: between the columns. */
export const REST: Point = { x: COLUMNS[1], y: NEUTRAL }

export const restOf = (gear: Gear | undefined) => (gear ? SLOTS[gear] : REST)

const NEUTRAL_BAND = 12
const ENGAGE_AT = 0.6

const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n))

const nearestColumn = (x: number) =>
  COLUMNS.reduce<number>((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), COLUMNS[0])

// Reverse has no slot above it.
const topOf = (column: number) => (column === COLUMNS[2] ? NEUTRAL : TOP)

/** Where the stick goes when pulled towards `to`: along the slots, never across the plate. */
export function pull(from: Point, to: Point): Point {
  const side = Math.sign(from.y - NEUTRAL)
  if (side !== 0 && (to.y - NEUTRAL) * side > NEUTRAL_BAND) {
    return { x: from.x, y: clamp(to.y, topOf(from.x), BOTTOM) }
  }
  if (Math.abs(to.y - NEUTRAL) <= NEUTRAL_BAND) {
    return { x: clamp(to.x, COLUMNS[0], COLUMNS[2]), y: NEUTRAL }
  }
  const x = nearestColumn(to.x)
  return { x, y: clamp(to.y, topOf(x), BOTTOM) }
}

/** The gear a released stick falls into, if it is far enough down a slot. */
export function gearAt(at: Point): Gear | undefined {
  const depth = Math.abs(at.y - NEUTRAL) / (BOTTOM - NEUTRAL)
  if (depth < ENGAGE_AT) return undefined
  return GEARS.find(
    gear =>
      SLOTS[gear].x === at.x &&
      Math.sign(SLOTS[gear].y - NEUTRAL) === Math.sign(at.y - NEUTRAL),
  )
}

/** The corners the stick turns between two places. */
export function route(from: Point, to: Point): Point[] {
  if (from.x === to.x) return [from, to]
  return [from, { x: from.x, y: NEUTRAL }, { x: to.x, y: NEUTRAL }, to]
}

export function along(points: Point[], progress: number): Point {
  const lengths = points
    .slice(1)
    .map((p, i) => Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y))
  let left = lengths.reduce((a, b) => a + b, 0) * clamp(progress, 0, 1)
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
