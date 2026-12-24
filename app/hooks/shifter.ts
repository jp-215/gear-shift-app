import type { ForwardGear, Gear } from '../../shared/gears'

export type Shifter = {
  /** None when there is no session, or its model has no gear here. */
  engaged?: ForwardGear
  /** The gear before this one: where reverse goes. */
  previous?: ForwardGear
  /** The gear the stick is heading for while Claude has not answered. */
  pending?: Gear
  note?: string
  isProblem?: boolean
}

export type ShifterEvent =
  | { type: 'request'; gear: Gear }
  | { type: 'engaged'; gear: ForwardGear; note?: string }
  | { type: 'failed'; problem: string }
  /** The session's model, changed by someone else. */
  | { type: 'sync'; gear?: ForwardGear }
  /** A different session, or none. */
  | { type: 'attach'; gear?: ForwardGear }

const move = (state: Shifter, gear: ForwardGear | undefined): Shifter => ({
  engaged: gear,
  previous: gear === state.engaged ? state.previous : (state.engaged ?? state.previous),
})

export function shifter(state: Shifter, event: ShifterEvent): Shifter {
  switch (event.type) {
    case 'request':
      return { engaged: state.engaged, previous: state.previous, pending: event.gear }
    case 'engaged':
      return { ...move(state, event.gear), note: event.note }
    case 'failed':
      return {
        engaged: state.engaged,
        previous: state.previous,
        note: event.problem,
        isProblem: true,
      }
    case 'sync':
      return state.pending || event.gear === state.engaged ? state : move(state, event.gear)
    case 'attach':
      return { engaged: event.gear }
  }
}
