import { describe, expect, test } from 'vitest'
import { along, BOTTOM, COLUMNS, gearAt, NEUTRAL, pull, route, SLOTS, TOP } from './slots'
import { gearOf } from '../shared/gears'
import { type Shifter, shifter } from './shifter'

const [left, middle, right] = COLUMNS

describe('shifter', () => {
  const opus: Shifter = { engaged: '3' }

  test('a confirmed shift remembers the gear before it', () => {
    const pending = shifter(opus, { type: 'request', gear: '1' })
    expect(pending).toMatchObject({ engaged: '3', pending: '1' })
    expect(shifter(pending, { type: 'engaged', gear: '1' })).toEqual({
      engaged: '1',
      previous: '3',
    })
  })

  test('reversing twice returns to where you started', () => {
    const haiku = shifter(opus, { type: 'engaged', gear: '1' })
    const back = shifter(haiku, { type: 'engaged', gear: haiku.previous! })
    expect(back).toEqual({ engaged: '3', previous: '1' })
  })

  test('a model changed in the terminal moves the stick, but not mid-shift', () => {
    expect(shifter(opus, { type: 'sync', gear: '4' })).toEqual({ engaged: '4', previous: '3' })
    const pending: Shifter = { engaged: '3', pending: '1' }
    expect(shifter(pending, { type: 'sync', gear: '4' })).toBe(pending)
  })

  test('another session starts with no gear to go back to', () => {
    expect(shifter({ engaged: '1', previous: '3' }, { type: 'attach', gear: '2' })).toEqual({
      engaged: '2',
    })
  })

  test('only the exact models have gears', () => {
    expect(gearOf('claude-opus-5-6')).toBe('3')
    expect(gearOf('claude-opus-5-5')).toBeUndefined()
    expect(gearOf(undefined)).toBeUndefined()
  })

  test('a failed shift keeps the old gear, and the next one clears the problem', () => {
    const failed = shifter({ ...opus, pending: '4' }, { type: 'failed', problem: 'No' })
    expect(failed).toEqual({ engaged: '3', note: 'No', isProblem: true })
    expect(shifter(failed, { type: 'request', gear: '1' }).note).toBeUndefined()
  })
})

describe('gate', () => {
  test('the stick cannot cross the plate between slots', () => {
    expect(pull(SLOTS['1'], { x: middle, y: TOP })).toEqual(SLOTS['1'])
  })

  test('it slides along neutral, then into the nearest slot', () => {
    const neutral = pull(SLOTS['1'], { x: 100, y: NEUTRAL })
    expect(neutral).toEqual({ x: 100, y: NEUTRAL })
    expect(pull(neutral, { x: middle + 9, y: BOTTOM + 40 })).toEqual(SLOTS['4'])
  })

  test('there is no slot above reverse', () => {
    const at = pull({ x: right, y: NEUTRAL }, { x: right, y: TOP })
    expect(at).toEqual({ x: right, y: NEUTRAL })
    expect(gearAt(at)).toBeUndefined()
  })

  test('every slot end is its own gear, and a half-pulled stick is none', () => {
    for (const gear of ['1', '2', '3', '4', 'R'] as const) {
      expect(gearAt(SLOTS[gear])).toBe(gear)
    }
    expect(gearAt({ x: left, y: NEUTRAL + 20 })).toBeUndefined()
  })

  test('a shift between columns travels through neutral', () => {
    const path = route(SLOTS['1'], SLOTS['4'])
    expect(along(path, 0.5).y).toBe(NEUTRAL)
    expect(along(path, 1)).toEqual(SLOTS['4'])
    expect(along(route(SLOTS['1'], SLOTS['1']), 0.5)).toEqual(SLOTS['1'])
  })
})
