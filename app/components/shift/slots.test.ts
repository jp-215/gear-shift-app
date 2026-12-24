import { expect, test } from 'vitest'
import { detent, DETENT, gearAt, REST, SLOTS } from './slots'

test('away from a gear the stick follows the pointer exactly', () => {
  expect(detent({ x: 0, y: 0.5 })).toEqual({ x: 0, y: 0.5 })
})

test('near a gear it catches that gear', () => {
  expect(detent({ x: 0, y: 1 - DETENT / 2 })).toEqual(SLOTS['4'])
  expect(gearAt(detent({ x: 0, y: 0.9 }))).toBe('4')
})

test('near neutral it catches neutral', () => {
  expect(detent({ x: 0, y: DETENT / 2 })).toEqual(REST)
})

test('a pointer that stops short of the gear does not engage it', () => {
  expect(gearAt(detent({ x: 0, y: 0.5 }))).toBeUndefined()
})
