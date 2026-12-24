import { describe, expect, test } from 'vitest'
import { lapOf, litLights, powerOf, startRace, standings, step, type Controls } from './race'
import { TRACK } from './track'

const NONE: Controls = { push: false, brake: false }
const PUSH: Controls = { push: true, brake: false }
const DT = 0.05

function run(race: ReturnType<typeof startRace>, controls: Controls, seconds: number, power = 1) {
  let next = race
  for (let t = 0; t < seconds; t += DT) next = step(next, TRACK, controls, power, DT)
  return next
}

describe('track', () => {
  test('a lap is a few kilometres, and it closes on itself', () => {
    expect(TRACK.length).toBeGreaterThan(3000)
    expect(TRACK.length).toBeLessThan(6000)
    expect(TRACK.at(TRACK.length)).toEqual(TRACK.at(0))
  })

  test('the corners ask for less speed than the straights', () => {
    const limits = TRACK.points.map((_, i) => TRACK.limit(i * 2))
    expect(Math.min(...limits)).toBeLessThan(30)
    expect(Math.max(...limits)).toBe(75)
  })
})

describe('race', () => {
  test('the player only moves when pushing', () => {
    expect(run(startRace(), NONE, 5).cars[0]!.speed).toBe(0)
    expect(run(startRace(), PUSH, 5).cars[0]!.speed).toBeGreaterThan(35)
  })

  test('the cars wait on the grid until the first push', () => {
    const waiting = run(startRace(), NONE, 5)
    expect(waiting.cars[1]!.metres).toBe(-8)
    expect(run(waiting, PUSH, 1).cars[1]!.metres).toBeGreaterThan(-8)
  })

  test('a stronger model gets the car up to speed sooner', () => {
    const slow = run(startRace(), PUSH, 5, powerOf('1'))
    const fast = run(startRace(), PUSH, 5, powerOf('4'))
    expect(fast.cars[0]!.speed).toBeGreaterThan(slow.cars[0]!.speed)
  })

  test('taking a corner too fast costs speed', () => {
    const corner = TRACK.points.findIndex((_, i) => TRACK.limit(i * 2) < 30) * 2
    const race = startRace()
    const fast = { ...race, started: true, cars: [{ ...race.cars[0]!, metres: corner, speed: 70 }] }
    expect(step(fast, TRACK, NONE, 1, DT).cars[0]!.speed).toBeLessThan(69)
  })

  test('every car finishes, then the next race starts', () => {
    let race = startRace()
    let seconds = 0
    while (race.cars.some(car => car.finishedAt === undefined) && seconds < 1200) {
      race = step(race, TRACK, PUSH, 1, DT)
      seconds += DT
    }
    expect(race.cars.every(car => car.finishedAt !== undefined)).toBe(true)
    expect(race.restartAt).toBeDefined()
    const again = run(race, NONE, 7)
    expect(again.time).toBeLessThan(7)
    expect(again.cars[0]!.metres).toBe(0)
  })

  test('the standings put the car furthest along first, and the player on pole', () => {
    expect(standings(startRace())[0]!.isPlayer).toBe(true)
    const ahead = run(startRace(), PUSH, 10)
    expect(standings(ahead)[0]!.isPlayer).toBe(true)
  })

  test('laps count from the start line and never pass the last', () => {
    const race = startRace()
    const car = race.cars[0]!
    expect(lapOf(car, race, TRACK.length)).toBe(1)
    expect(lapOf({ ...car, metres: TRACK.length + 1 }, race, TRACK.length)).toBe(2)
    expect(lapOf({ ...car, metres: 99 * TRACK.length }, race, TRACK.length)).toBe(race.laps)
  })

  test('the lights come on with speed', () => {
    expect(litLights(0)).toBe(0)
    expect(litLights(70)).toBe(10)
  })
})
