import { describe, expect, test } from 'vitest'
import { gearOf } from '../../shared/gears'
import { type Shifter, shifter, slotOf } from './shifter'

describe('shifter', () => {
  const opus: Shifter = { engaged: '3' }

  test('a confirmed shift remembers the gear before it', () => {
    const pending = shifter(opus, { type: 'request', gear: '1' })
    expect(pending).toMatchObject({ engaged: '3', pending: '1' })
    expect(shifter(pending, { type: 'engaged', gear: '1' })).toEqual({
      engaged: '1',
      previous: '3',
    })
  })

  test('reversing twice returns to where you started', () => {
    const haiku = shifter(opus, { type: 'engaged', gear: '1' })
    const back = shifter(haiku, { type: 'engaged', gear: haiku.previous! })
    expect(back).toEqual({ engaged: '3', previous: '1' })
  })

  test('a model changed in the terminal moves the stick, but not mid-shift', () => {
    expect(shifter(opus, { type: 'sync', gear: '4' })).toEqual({ engaged: '4', previous: '3' })
    const pending: Shifter = { engaged: '3', pending: '1' }
    expect(shifter(pending, { type: 'sync', gear: '4' })).toBe(pending)
  })

  test('another session starts with no gear to go back to', () => {
    expect(shifter({ engaged: '1', previous: '3' }, { type: 'attach', gear: '2' })).toEqual({
      engaged: '2',
    })
  })

  test('Remix keeps the model, also when that changes, until another gear', () => {
    const remix = shifter({ engaged: '3', previous: '1' }, { type: 'remix' })
    expect(slotOf(remix)).toBe('M')
    const synced = shifter(remix, { type: 'sync', gear: '4' })
    expect(synced).toEqual({ engaged: '4', previous: '3', isRemix: true })
    expect(slotOf(shifter(synced, { type: 'engaged', gear: '4' }))).toBe('4')
  })

  test('only the exact models have gears', () => {
    expect(gearOf('claude-opus-5-6')).toBe('3')
    expect(gearOf('claude-opus-5-5')).toBeUndefined()
    expect(gearOf(undefined)).toBeUndefined()
  })

  test('a failed shift keeps the old gear, and the next one clears the problem', () => {
    const failed = shifter({ ...opus, pending: '4' }, { type: 'failed', problem: 'No' })
    expect(failed).toEqual({ engaged: '3', note: 'No', isProblem: true })
    expect(shifter(failed, { type: 'request', gear: '1' }).note).toBeUndefined()
  })
})
