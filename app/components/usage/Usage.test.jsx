import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Usage } from './Usage'

/** @import { ModelTokens } from '../../../shared/link' */

/** @type {ModelTokens[]} */
const usage = [
  { model: 'claude-opus-5-6', input: 1234, output: 56, total: 1290 },
  { model: 'claude-haiku-5-5', input: 2000000, output: 345678, total: 2345678 },
]

const cells = (/** @type {string} */ name) =>
  [...screen.getByRole('row', { name: new RegExp(`^${name}`) }).children].map(cell => cell.textContent)

test('before the first turn it says no tokens are used', () => {
  const { rerender } = render(<Usage />)
  expect(screen.getByRole('heading', { name: 'Token usage' })).toBeTruthy()
  expect(screen.getByText('No tokens used yet')).toBeTruthy()
  expect(screen.queryByRole('table')).toBeNull()
  rerender(<Usage usage={[]} />)
  expect(screen.getByText('No tokens used yet')).toBeTruthy()
  expect(screen.queryByRole('table')).toBeNull()
})

test('it shows input, output and total tokens for each model, in the order given', () => {
  render(<Usage usage={usage} />)
  expect(screen.getByRole('heading', { name: 'Token usage' })).toBeTruthy()
  expect(screen.getAllByRole('columnheader').map(cell => cell.textContent)).toEqual([
    'Model',
    'Input',
    'Output',
    'Total',
  ])
  expect(screen.getAllByRole('rowheader').map(cell => cell.textContent)).toEqual(['Opus 5.6', 'Haiku 5.5'])
  expect(cells('Opus 5.6')).toEqual(['Opus 5.6', '1,234', '56', '1,290'])
  expect(cells('Haiku 5.5')).toEqual(['Haiku 5.5', '2,000,000', '345,678', '2,345,678'])
  expect(screen.queryByText('No tokens used yet')).toBeNull()
})

test('a model without a gear shows by its id', () => {
  render(<Usage usage={[{ model: 'claude-opus-5-5', input: 10, output: 5, total: 15 }]} />)
  expect(cells('claude-opus-5-5')).toEqual(['claude-opus-5-5', '10', '5', '15'])
})

test('the panel is solid, so the window does not let clicks through it', () => {
  render(<Usage />)
  expect(screen.getByRole('region', { name: 'Token usage' }).classList.contains('solid')).toBe(true)
})
