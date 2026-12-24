import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Cockpit } from './Cockpit'

/** @import { Gear } from '../../../shared/gears' */

/** @type {[Gear | undefined, string, number][]} */
const CASES = [
  [undefined, 'N', 0],
  ['1', '1', 2],
  ['4', '4', 8],
  ['M', 'M', 10],
]

test.each(CASES)('in gear %s the wheel reads %s with %i lights lit', (gear, label, lit) => {
  const { container } = render(<Cockpit gear={gear}>controls</Cockpit>)
  expect(container.querySelector('.wheel text')?.textContent).toBe(label)
  expect(container.querySelectorAll('.lit')).toHaveLength(lit)
})
