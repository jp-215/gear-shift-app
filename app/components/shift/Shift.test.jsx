import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { Shift } from './Shift'
import { along, BOTTOM, COLUMNS, GEARS, gearAt, NEUTRAL, pull, route, SLOTS, TOP } from './slots'

const [left, middle, right] = COLUMNS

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
    fireEvent.click(screen.getByRole('button', { name: 'Reverse' }))
    expect(onPick).toHaveBeenCalledExactlyOnceWith('R')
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
    for (const gear of GEARS) {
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
