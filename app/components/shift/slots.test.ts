import { expect, test } from 'vitest'
import { DETENT, friction, gearAt, REST, SLOTS } from './slots'

test('a stick at rest holds still for a small pull', () => {
  expect(friction(REST, { x: 0, y: -0.2 })).toEqual(REST)
})

test('past the detent it trails the pointer by the detent', () => {
  expect(friction(REST, { x: 0, y: 0.8 }).y).toBeCloseTo(0.8 - DETENT)
  expect(friction(REST, { x: 0, y: -0.8 }).y).toBeCloseTo(-(0.8 - DETENT))
})

test('a small pull back keeps gear 4 engaged, a long one lets it go', () => {
  // The stick sits at the near end of gear 4's slot.
  expect(friction(SLOTS['4'], { x: 0, y: 0.7 })).toEqual(SLOTS['4'])
  expect(gearAt(friction(SLOTS['4'], { x: 0, y: 0.7 }))).toBe('4')
  expect(gearAt(friction(SLOTS['4'], { x: 0, y: 0.2 }))).toBeUndefined()
})
