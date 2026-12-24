/** The window with the simulation showing. */
export const FRAME = { width: 760, height: 536 }
/** The window with only the gear shift, its session dropdown and its button. */
export const COMPACT = { width: 276, height: 530 }

/** What the preload script puts on `window.gearFrame`: the window around the gear shift. */
export type FrameApi = {
  /** Whether the pointer is over something drawn; elsewhere clicks pass through. */
  setSolid: (isSolid: boolean) => void
  /** Shows the whole simulation, or only the gear shift. */
  setFull: (isFull: boolean) => void
}
