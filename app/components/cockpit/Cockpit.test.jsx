import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Cockpit } from './Cockpit'

test('the wheel shows the gear the stick is in', () => {
  const { container } = render(<Cockpit gear="2">controls</Cockpit>)
  expect(container.querySelector('.wheel .gear')?.textContent).toBe('2')
})

test('with nothing engaged the wheel reads N, and the lights start off', () => {
  const { container } = render(<Cockpit>controls</Cockpit>)
  expect(container.querySelector('.wheel .gear')?.textContent).toBe('N')
  expect(container.querySelectorAll('.lit')).toHaveLength(0)
})

test('the pedals are buttons the driver can press', () => {
  const { container } = render(<Cockpit>controls</Cockpit>)
  expect(container.querySelectorAll('.pedals button')).toHaveLength(2)
})

test('the simulation can be hidden again, and only then', () => {
  const onHide = () => {}
  const { container, rerender } = render(<Cockpit onHide={onHide}>controls</Cockpit>)
  expect(container.querySelector('.expand')?.textContent).toBe('Hide simulation')
  rerender(<Cockpit>controls</Cockpit>)
  expect(container.querySelector('.expand')).toBeNull()
})
