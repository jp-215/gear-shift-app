import type { ForwardGear } from './gears'

export type TeamMember = {
  id: string
  /** `planner`, `builder` or `reviewer`. */
  role: string
  task: string
  status: 'working' | 'done' | 'failed'
  /** What the member handed back. */
  report?: string
}

/** One brief given to the sub team, and what Claude said about it. */
export type Remix = {
  id: string
  brief: string
  status: 'working' | 'done' | 'stopped' | 'failed'
  team: TeamMember[]
  /** Missing from a plugin older than the app. */
  replies?: string[]
  problem?: string
}

/** Running token totals for one model in one session. */
export type ModelTokens = {
  /** The API's model id, e.g. `claude-opus-5-6`. */
  model: string
  /** Every prompt token: uncached + cache reads + cache writes. */
  input: number
  output: number
  /** input + output. */
  total: number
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
  /** Earlier briefs, oldest first. */
  past?: Remix[]
  /** Per model, in the order first used. Missing from a plugin older than the app. */
  usage?: ModelTokens[]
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
  shift: (gear: ForwardGear) => Promise<ShiftResult>
  /** Gives the sub team a brief. Its progress arrives with the session's view. */
  remix: (brief: string) => Promise<ShiftResult>
}
