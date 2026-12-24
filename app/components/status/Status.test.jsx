import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { Status } from './Status'

/** @import { SessionView } from '../../../shared/link' */

afterEach(() => vi.useRealTimers())

/** @type {SessionView} */
const attached = { id: 'a', folder: 'work', model: 'claude-opus-5-6', status: 'idle' }
const props = { hasEnded: false, isMuted: false, onToggleMute: () => {}, onClose: () => {} }
const text = () => screen.getByRole('status').textContent

test('it says when it has looked for a while without finding a session', () => {
  vi.useFakeTimers()
  render(<Status {...props} state={{}} />)
  expect(text()).toBe('Looking for a Claude Code session…')
  act(() => vi.advanceTimersByTime(5000))
  expect(text()).toBe('No engine found. Still looking…')
})

test('it points to the terminal when Claude asks there', () => {
  const state = { engaged: /** @type {const} */ ('3'), pending: /** @type {const} */ ('1') }
  const { rerender } = render(<Status {...props} state={state} attached={attached} />)
  expect(text()).toBe('Shifting to Haiku 5.5…')
  rerender(<Status {...props} state={state} attached={{ ...attached, status: 'busy' }} />)
  expect(text()).toBe('Shifts when Claude is free…')
  rerender(<Status {...props} state={state} attached={{ ...attached, status: 'waiting' }} />)
  expect(text()).toBe('Claude is asking you in the terminal')
})

test('it says the engine is off when the session closes', () => {
  render(<Status {...props} state={{}} hasEnded />)
  expect(text()).toBe('Session closed. Engine off.')
})

test('it names the model, one without a gear included', () => {
  const { rerender } = render(<Status {...props} state={{ engaged: '4' }} attached={attached} />)
  expect(screen.getByText('Fable 5.2')).toBeTruthy()
  rerender(<Status {...props} state={{ engaged: '4', isRemix: true }} attached={attached} />)
  expect(screen.getByText('Remix on Fable 5.2')).toBeTruthy()
  rerender(<Status {...props} state={{}} attached={{ ...attached, model: 'claude-opus-5-5' }} />)
  expect(screen.getByText('claude-opus-5-5')).toBeTruthy()
})

test('each button does its own job', () => {
  const onToggleMute = vi.fn()
  const onClose = vi.fn()
  render(<Status {...props} state={{}} isMuted onToggleMute={onToggleMute} onClose={onClose} />)
  fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }))
  expect(onToggleMute).toHaveBeenCalledOnce()
  expect(onClose).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Close Gear Shift' }))
  expect(onClose).toHaveBeenCalledOnce()
})
