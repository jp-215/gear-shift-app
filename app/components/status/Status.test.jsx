import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { Status } from './Status'

/** @import { SessionView } from '../../../shared/link' */

afterEach(() => vi.useRealTimers())

/** @type {SessionView} */
const attached = { id: 'a', folder: 'work', model: 'claude-opus-5-6', status: 'idle' }
const text = () => screen.getByRole('status').textContent

test('it says when it has looked for a while without finding a session', () => {
  vi.useFakeTimers()
  render(<Status state={{}} hasEnded={false} />)
  expect(text()).toBe('Looking for a Claude Code session…')
  act(() => vi.advanceTimersByTime(5000))
  expect(text()).toBe('No engine found. Still looking…')
})

test('it points to the terminal when Claude asks there', () => {
  const state = { engaged: /** @type {const} */ ('3'), pending: /** @type {const} */ ('1') }
  const { rerender } = render(<Status state={state} attached={attached} hasEnded={false} />)
  expect(text()).toBe('Shifting to Haiku 5.5…')
  rerender(<Status state={state} attached={{ ...attached, status: 'busy' }} hasEnded={false} />)
  expect(text()).toBe('Shifts when Claude is free…')
  rerender(<Status state={state} attached={{ ...attached, status: 'waiting' }} hasEnded={false} />)
  expect(text()).toBe('Claude is asking you in the terminal')
})

test('it says the engine is off when the session closes', () => {
  render(<Status state={{}} hasEnded />)
  expect(text()).toBe('Session closed. Engine off.')
})
