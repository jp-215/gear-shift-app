export type Point = { x: number; y: number }

export type Track = {
  /** One lap, in metres. */
  length: number
  /** The circuit in map units, one point every `STEP` metres from the start line. */
  points: Point[]
  /** Map position `metres` along the lap from the start line. Wraps past the lap. */
  at: (metres: number) => Point
  /** The fastest a car can take the corner at `metres`, in m/s. */
  limit: (metres: number) => number
}

/** Metres per map unit. */
export const METRES_PER_UNIT = 8
/** Distance between samples, in metres. */
export const STEP = 2
const TOP_SPEED = 75
/** The most sideways acceleration a car can take through a corner, in m/s². */
const GRIP = 40
/** How many samples either side of a point the corner is measured over. */
const HALF_WINDOW = 5
const CURVE_STEPS = 8

type Segment = { to: Point; control?: Point }

const START: Point = { x: 14, y: 70 }
// The circuit as drawn on the map: straight lines, and curves through a control point.
const SEGMENTS: Segment[] = [
  { to: { x: 62, y: 68 } },
  { to: { x: 88, y: 50 }, control: { x: 80, y: 66 } },
  { to: { x: 106, y: 34 } },
  { to: { x: 126, y: 36 } },
  { to: { x: 144, y: 20 } },
  { to: { x: 176, y: 16 } },
  { to: { x: 212, y: 10 } },
  { to: { x: 244, y: 30 }, control: { x: 236, y: 8 } },
  { to: { x: 250, y: 62 } },
  { to: { x: 222, y: 86 }, control: { x: 252, y: 84 } },
  { to: { x: 150, y: 84 } },
  { to: { x: 92, y: 84 } },
  { to: START, control: { x: 40, y: 84 } },
]

function outline(): Point[] {
  const points: Point[] = []
  let from = START
  for (const { to, control } of SEGMENTS) {
    if (control) {
      for (let i = 1; i <= CURVE_STEPS; i++) {
        const t = i / CURVE_STEPS
        const u = 1 - t
        points.push({
          x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
          y: u * u * from.y + 2 * u * t * control.y + t * t * to.y,
        })
      }
    } else {
      points.push(to)
    }
    from = to
  }
  // The last point is the start line again.
  points.pop()
  return [START, ...points]
}

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

/** Cuts the circuit into points `STEP` metres apart. */
function resample(corners: Point[]) {
  const loop = [...corners, corners[0]!]
  const along = [0]
  for (let i = 1; i < loop.length; i++) along.push(along[i - 1]! + distance(loop[i - 1]!, loop[i]!))
  const length = along.at(-1)! * METRES_PER_UNIT
  const count = Math.round(length / STEP)
  const points: Point[] = []
  let seg = 0
  for (let k = 0; k < count; k++) {
    const units = (k * STEP) / METRES_PER_UNIT
    while (seg < loop.length - 2 && along[seg + 1]! < units) seg++
    const a = loop[seg]!
    const b = loop[seg + 1]!
    const span = along[seg + 1]! - along[seg]!
    const t = span > 0 ? (units - along[seg]!) / span : 0
    points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
  }
  return { length, count, points }
}

const normalise = (angle: number) => ((angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI

/** The speed limit at each point, from how sharply the track turns there. */
function limits(points: Point[]): number[] {
  const n = points.length
  const wrap = (i: number) => points[((i % n) + n) % n]!
  return points.map((p, i) => {
    const before = wrap(i - HALF_WINDOW)
    const after = wrap(i + HALF_WINDOW)
    const turn = Math.abs(
      normalise(Math.atan2(after.y - p.y, after.x - p.x) - Math.atan2(p.y - before.y, p.x - before.x)),
    )
    const arc = 2 * HALF_WINDOW * STEP
    const bend = turn / arc
    return Math.min(TOP_SPEED, Math.sqrt(GRIP / Math.max(bend, 1e-6)))
  })
}

function build(): Track {
  const { length, count, points } = resample(outline())
  const speeds = limits(points)
  const index = (metres: number) => {
    const wrapped = ((metres % length) + length) % length
    return Math.floor(wrapped / STEP) % count
  }
  return {
    length,
    points,
    at: metres => points[index(metres)]!,
    limit: metres => speeds[index(metres)]!,
  }
}

/** The Monza-style circuit the race runs on. */
export const TRACK: Track = build()
