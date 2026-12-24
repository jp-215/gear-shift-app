import { act, render, screen, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'

/** @import { LinkView, ModelTokens } from '../shared/link' */

/** @type {(view: LinkView) => void} */
let push
const stop = vi.fn()

/** @param {ModelTokens[]} [usage] */
const attachedWith = usage => {
  const attached = { id: 'a', folder: 'gear-shift-app', model: 'claude-opus-5-6', status: /** @type {const} */ ('idle'), usage }
  return { sessions: [attached], attached, hasEnded: false }
}

/** Puts the preload script's two APIs on the window, with `first` as the link's answer. */
const open = (/** @type {LinkView} */ first) => {
  window.gearShift = {
    view: vi.fn(async () => first),
    onView: vi.fn(listener => {
      push = listener
      return stop
    }),
    attach: vi.fn(),
    shift: vi.fn(),
    remix: vi.fn(),
  }
  window.gearFrame = { setSolid: vi.fn(), setView: vi.fn() }
}

const panel = () => within(screen.getByRole('region', { name: 'Token usage' }))

const cells = (/** @type {string} */ name) =>
  [...panel().getByRole('row', { name: new RegExp(`^${name}`) }).children].map(cell => cell.textContent)

beforeEach(() => {
  stop.mockClear()
  // jsdom has no matchMedia; with reduced motion the stick arrives at once.
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
})

test('with no session attached, the compact view says no tokens are used', async () => {
  open({ sessions: [], hasEnded: false })
  const { container } = render(<App />)
  await act(async () => {})
  expect(container.querySelector('main.compact .dock .usage')).toBe(screen.getByRole('region', { name: 'Token usage' }))
  expect(panel().getByRole('heading', { name: 'Token usage' })).toBeTruthy()
  expect(panel().getByText('No tokens used yet')).toBeTruthy()
  expect(panel().queryByRole('table')).toBeNull()
  expect(window.gearFrame.setView).toHaveBeenCalledWith('gate')
})

test('an attached session that has not had a turn says no tokens are used', async () => {
  open(attachedWith())
  render(<App />)
  await act(async () => {})
  expect(panel().getByText('No tokens used yet')).toBeTruthy()
})

test("it shows the attached session's totals for each model", async () => {
  open(attachedWith([{ model: 'claude-opus-5-6', input: 1200, output: 300, total: 1500 }]))
  render(<App />)
  expect(await panel().findByRole('table')).toBeTruthy()
  expect(cells('Opus 5.6')).toEqual(['Opus 5.6', '1,200', '300', '1,500'])
  expect(panel().queryByText('No tokens used yet')).toBeNull()
})

test('a later view with larger totals replaces the row', async () => {
  open(attachedWith([{ model: 'claude-opus-5-6', input: 1200, output: 300, total: 1500 }]))
  const { unmount } = render(<App />)
  await panel().findByRole('table')
  act(() =>
    push(
      attachedWith([
        { model: 'claude-opus-5-6', input: 5400, output: 1250, total: 6650 },
        { model: 'claude-haiku-5-5', input: 800, output: 90, total: 890 },
      ]),
    ),
  )
  expect(panel().getAllByRole('rowheader').map(cell => cell.textContent)).toEqual(['Opus 5.6', 'Haiku 5.5'])
  expect(cells('Opus 5.6')).toEqual(['Opus 5.6', '5,400', '1,250', '6,650'])
  expect(cells('Haiku 5.5')).toEqual(['Haiku 5.5', '800', '90', '890'])
  expect(panel().queryByText('1,500')).toBeNull()
  unmount()
  expect(stop).toHaveBeenCalledTimes(1)
})
