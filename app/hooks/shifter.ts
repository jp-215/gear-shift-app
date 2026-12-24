import type { ForwardGear, Gear } from '../../shared/gears'

export type Shifter = {
  /** The model's gear. None without a session, or for a model with no gear here. */
  engaged?: ForwardGear
  /** The stick is in Remix; the model stays as it is. */
  isRemix?: boolean
  /** The gear the stick is heading for while Claude has not answered. */
  pending?: Gear
  note?: string
  isProblem?: boolean
}

export type ShifterEvent =
  | { type: 'request'; gear: Gear }
  | { type: 'engaged'; gear: ForwardGear; note?: string }
  | { type: 'remix' }
  | { type: 'failed'; problem: string }
  /** The session's model, changed by someone else. */
  | { type: 'sync'; gear?: ForwardGear }
  /** A different session, or none. */
  | { type: 'attach'; gear?: ForwardGear }

/** The slot the stick belongs in when nobody is moving it. */
export const slotOf = (state: Shifter): Gear | undefined => (state.isRemix ? 'M' : state.engaged)

export function shifter(state: Shifter, event: ShifterEvent): Shifter {
  const { engaged, isRemix } = state
  switch (event.type) {
    case 'request':
      return { engaged, isRemix, pending: event.gear }
    case 'engaged':
      return { engaged: event.gear, note: event.note }
    case 'remix':
      return { engaged, isRemix: true }
    case 'failed':
      return { engaged, isRemix, note: event.problem, isProblem: true }
    case 'sync':
      return state.pending || event.gear === engaged ? state : { engaged: event.gear, isRemix }
    case 'attach':
      return { engaged: event.gear }
  }
}
