import type { ForwardGear } from '../../shared/gears'
import type { Track } from './track'

export type Car = {
  id: string
  name: string
  isPlayer: boolean
  /** The share of the braking target an AI car drives to. */
  pace: number
  /** Distance from the start line in metres. Negative on the grid. */
  metres: number
  /** In m/s. */
  speed: number
  /** The race time this car crossed the line for the last lap. */
  finishedAt?: number | undefined
}

export type Race = {
  /** Whether the lights have gone out, which happens on the first push. */
  started?: boolean | undefined
  /** Seconds since the race started. */
  time: number
  laps: number
  cars: Car[]
  /** When the next race starts, once every car has finished. */
  restartAt?: number | undefined
}

/** What the driver is holding: the pedals, or W/S and the arrows. */
export type Controls = { push: boolean; brake: boolean }

export const LAPS = 3
/** The push of the engine at a standstill, in m/s². It fades to nothing at the top speed. */
const ENGINE = 12
/** The brakes, in m/s². */
const BRAKE = 30
const DRAG = 0.0002
const TOP_SPEED = 75
/** Losing the track costs this much speed a second, in m/s². */
const OFF_TRACK = 25
/** Within this many metres behind another car, a car gets a little push from its slipstream. */
const DRAFT_METRES = 25
const DRAFT = 1.03
/** How far ahead an AI car looks for a corner to brake for, in metres. */
const LOOK_AHEAD = 200
const RESTART_AFTER = 6
/** How fast a car slows down after the finish, in m/s². */
const COAST = 4
const GRID_GAP = 8
const PACES = [0.985, 0.975, 0.97, 0.965, 0.96] as const

/** How hard each model pushes the car, from its gear. */
export const POWER: Record<ForwardGear, number> = { '1': 0.92, '2': 0.96, '3': 1, '4': 1.03 }

/** The push for the model in gear, or the standard push with no model. */
export const powerOf = (model: ForwardGear | undefined) => (model ? POWER[model] : 1)

export function startRace(): Race {
  const player: Car = { id: 'you', name: 'You', isPlayer: true, pace: 1, metres: 0, speed: 0 }
  const rivals = PACES.map(
    (pace, i): Car => ({
      id: `car${i + 2}`,
      name: `Car ${i + 2}`,
      isPlayer: false,
      pace,
      metres: -GRID_GAP * (i + 1),
      speed: 0,
    }),
  )
  return { started: false, time: 0, laps: LAPS, cars: [player, ...rivals] }
}

/** The fastest a car can be here and still brake in time for every corner it can see ahead. */
export function brakingTarget(track: Track, metres: number): number {
  let target = Infinity
  for (let ahead = 0; ahead <= LOOK_AHEAD; ahead += 4) {
    const limit = track.limit(metres + ahead)
    target = Math.min(target, Math.sqrt(limit * limit + 2 * BRAKE * ahead))
  }
  return target
}

function advance(car: Car, track: Track, controls: Controls, power: number, dt: number, drafting: boolean): Car {
  if (car.finishedAt !== undefined) {
    const speed = Math.max(0, car.speed - COAST * dt)
    return { ...car, speed, metres: car.metres + ((car.speed + speed) / 2) * dt }
  }
  let push = 0
  let brake = 0
  if (car.isPlayer) {
    push = controls.push ? 1 : 0
    brake = controls.brake ? 1 : 0
  } else {
    const target = brakingTarget(track, car.metres) * car.pace
    push = car.speed < target ? 1 : 0
    brake = car.speed > target ? 1 : 0
  }
  const engine =
    push * ENGINE * (car.isPlayer ? power : 1) * (drafting ? DRAFT : 1) * Math.max(0, 1 - car.speed / TOP_SPEED)
  const offTrack = car.speed > track.limit(car.metres) * 1.05 ? OFF_TRACK : 0
  const acceleration = engine - brake * BRAKE - DRAG * car.speed * car.speed - offTrack
  const speed = Math.max(0, car.speed + acceleration * dt)
  return { ...car, speed, metres: car.metres + ((car.speed + speed) / 2) * dt }
}

/** Moves the race on by `dt` seconds. The player's car uses `power` and `controls`. */
export function step(race: Race, track: Track, controls: Controls, power: number, dt: number): Race {
  if (race.restartAt !== undefined && race.time >= race.restartAt) return startRace()
  // The cars wait on the grid until the driver pushes.
  if (!race.started && !controls.push) return race
  const time = race.time + dt
  const cars = race.cars.map(car => {
    const drafting = race.cars.some(other => {
      const gap = other.metres - car.metres
      return gap > 0 && gap <= DRAFT_METRES
    })
    const next = advance(car, track, controls, power, dt, drafting)
    const isOver = next.finishedAt === undefined && next.metres >= race.laps * track.length
    return isOver ? { ...next, finishedAt: time } : next
  })
  const isOver = cars.every(car => car.finishedAt !== undefined)
  return { ...race, started: true, time, cars, restartAt: isOver ? (race.restartAt ?? time + RESTART_AFTER) : undefined }
}

/** The cars in race order: those that finished first, by time, then the rest by distance. */
export function standings(race: Race): Car[] {
  return [...race.cars].sort((a, b) => {
    if (a.finishedAt !== undefined || b.finishedAt !== undefined) {
      return (a.finishedAt ?? Infinity) - (b.finishedAt ?? Infinity)
    }
    return b.metres - a.metres
  })
}

/** The lap a car is on, from 1 to the last lap. */
export const lapOf = (car: Car, race: Race, length: number) =>
  Math.min(race.laps, Math.max(1, Math.floor(car.metres / length) + 1))

/** How many shift lights are on at this speed: one for every 7 m/s, ten at most. */
export const litLights = (speed: number) => Math.min(10, Math.floor(speed / 7))
