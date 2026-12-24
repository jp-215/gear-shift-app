import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { Shift } from './Shift'
import { along, GEARS, gearAt, pull, REST, route, SLOTS } from './slots'

const props = {
  at: SLOTS['3'],
  engaged: /** @type {const} */ ('3'),
  isDisabled: false,
  isHeld: false,
  onGrab: () => true,
  onDrag: () => {},
  onRelease: () => {},
  onPick: () => {},
}

describe('Shift', () => {
  test('it marks the engaged gear and reports the one picked', () => {
    const onPick = vi.fn()
    render(<Shift {...props} onPick={onPick} />)
    const opus = screen.getByRole('button', { name: 'Gear 3, Opus 5.6' })
    expect(opus.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Remix' }))
    expect(onPick).toHaveBeenCalledExactlyOnceWith('M')
  })

  test('without a session no gear can be picked', () => {
    render(<Shift {...props} engaged={undefined} isDisabled />)
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(GEARS.length)
    expect(buttons.every(button => button.hasAttribute('disabled'))).toBe(true)
  })
})

describe('gate', () => {
  test('the stick cannot cross the plate between slots', () => {
    expect(pull(SLOTS['1'], { x: 0, y: -1 })).toEqual(SLOTS['1'])
  })

  test('it slides along neutral, then into the nearest slot', () => {
    const neutral = pull(SLOTS['1'], { x: -0.4, y: 0.1 })
    expect(neutral).toEqual({ x: -0.4, y: 0 })
    expect(pull(neutral, { x: -0.1, y: 1.6 })).toEqual(SLOTS['4'])
    expect(pull(neutral, { x: 0.8, y: 2 })).toEqual(SLOTS.M)
  })

  test('every slot end is its own gear, and a half-pulled stick is none', () => {
    for (const gear of GEARS) expect(gearAt(SLOTS[gear])).toBe(gear)
    expect(gearAt({ x: -1, y: 0.4 })).toBeUndefined()
    expect(gearAt(REST)).toBeUndefined()
  })

  test('a shift between columns travels through neutral', () => {
    const path = route(SLOTS['1'], SLOTS['4'])
    expect(along(path, 0.5).y).toBeCloseTo(0)
    expect(along(path, 1)).toEqual(SLOTS['4'])
    expect(along(route(SLOTS['1'], SLOTS['1']), 0.5)).toEqual(SLOTS['1'])
  })
})

test('the right column has only its near slot', () => {
  expect(pull(REST, { x: 1, y: -1 })).toEqual({ x: 1, y: 0 })
})
