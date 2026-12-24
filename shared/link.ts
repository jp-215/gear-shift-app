import type { ForwardGear } from './gears'

export type TeamMember = {
  id: string
  /** `planner`, `builder` or `reviewer`. */
  role: string
  task: string
  status: 'working' | 'done' | 'failed'
}

/** One brief given to the sub team. The answer itself is in the terminal. */
export type Remix = {
  id: string
  brief: string
  status: 'working' | 'done' | 'stopped' | 'failed'
  team: TeamMember[]
  problem?: string
}

/** A Claude Code session with the plugin in it, as the window sees it. */
export type SessionView = {
  id: string
  folder: string
  model: string
  /** `waiting`: Claude Code has a question open in the terminal. */
  status: 'idle' | 'busy' | 'waiting'
  /** The latest one; kept until the next. */
  remix?: Remix
}

export type LinkView = {
  sessions: SessionView[]
  attached?: SessionView
  /** The attached session is over; the app is about to quit. */
  hasEnded: boolean
}

export type ShiftResult = { isDone: boolean; message: string }

/** What the preload script puts on `window.gearShift`. */
export type LinkApi = {
  view: () => Promise<LinkView>
  onView: (listener: (view: LinkView) => void) => () => void
  attach: (sessionId: string) => Promise<void>
  /** `isReverse` also rewinds the last prompt and its reply. */
  shift: (gear: ForwardGear, isReverse: boolean) => Promise<ShiftResult>
  /** Gives the sub team a brief. Its progress arrives with the session's view. */
  remix: (brief: string) => Promise<ShiftResult>
}
