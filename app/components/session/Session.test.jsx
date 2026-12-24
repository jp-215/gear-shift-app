import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Session } from './Session'

/** @import { SessionView } from '../../../shared/link' */

/** @type {SessionView} */
const one = { id: 'aaaa1', folder: 'work', model: 'claude-opus-5-6', status: 'idle' }
/** @type {SessionView} */
const two = { ...one, id: 'bbbb2', folder: 'play' }
const props = { hasEnded: false, isShifting: false, onAttach: () => {} }

test('one session is named, with nothing to choose', () => {
  render(<Session {...props} sessions={[one]} attached={one} />)
  expect(screen.getByText(/Driving work/)).toBeTruthy()
  expect(screen.queryByRole('combobox')).toBeNull()
})

test('with several, another can be picked', () => {
  const onAttach = vi.fn()
  render(<Session {...props} sessions={[one, two]} attached={one} onAttach={onAttach} />)
  fireEvent.change(screen.getByRole('combobox', { name: 'Session' }), { target: { value: two.id } })
  expect(onAttach).toHaveBeenCalledExactlyOnceWith(two.id)
})

test('with none, it says how to connect', () => {
  render(<Session {...props} sessions={[]} />)
  expect(screen.getByText('/reload-plugins')).toBeTruthy()
})

test('beside the gear shift alone, even one session is in a dropdown', () => {
  render(<Session {...props} isCompact sessions={[one]} attached={one} />)
  expect(screen.getByRole('option').textContent).toBe('work (aaaa)')
})

test('the dropdown picks another session', () => {
  const onAttach = vi.fn()
  render(<Session {...props} isCompact sessions={[one, two]} attached={one} onAttach={onAttach} />)
  fireEvent.change(screen.getByRole('combobox', { name: 'Session' }), { target: { value: two.id } })
  expect(onAttach).toHaveBeenCalledExactlyOnceWith(two.id)
})

test('the dropdown is off with no session to pick', () => {
  render(<Session {...props} isCompact sessions={[]} />)
  expect(screen.getByRole('combobox').hasAttribute('disabled')).toBe(true)
  expect(screen.getByRole('option').textContent).toBe('No Claude Code session')
})
