import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { startRace } from '../../sim/race'
import { Track } from './Track'

test('it draws every car, and the place and lap of the player', () => {
  const { container } = render(<Track race={startRace()} />)
  expect(container.querySelectorAll('circle')).toHaveLength(6)
  expect(container.querySelector('.hud')?.textContent).toBe('P1 · Lap 1/3')
})
