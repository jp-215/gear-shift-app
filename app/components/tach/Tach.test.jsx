import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Tach } from './Tach'

test('it names the model, one without a gear included', () => {
  const { rerender } = render(<Tach gear="4" model="claude-fable-5-2" isShifting={false} />)
  expect(screen.getByLabelText('Current model: Fable 5.2')).toBeTruthy()
  rerender(<Tach model="claude-opus-5-5" isShifting={false} />)
  expect(screen.getByLabelText('Current model: claude-opus-5-5')).toBeTruthy()
  rerender(<Tach isShifting={false} />)
  expect(screen.getByLabelText('No engine')).toBeTruthy()
})
