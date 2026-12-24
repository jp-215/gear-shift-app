import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Controls } from './Controls'

test('each button does its own job', () => {
  const onToggleMute = vi.fn()
  const onClose = vi.fn()
  render(<Controls isMuted onToggleMute={onToggleMute} onClose={onClose} />)
  fireEvent.click(screen.getByRole('button', { name: 'Sound off' }))
  expect(onToggleMute).toHaveBeenCalledOnce()
  expect(onClose).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(onClose).toHaveBeenCalledOnce()
})
