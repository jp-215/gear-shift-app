/** The window's size for what is showing: the gear shift, with the Remix chat beside it, or the simulation. */
export const SIZES = {
  gate: { width: 276, height: 530 },
  remix: { width: 664, height: 530 },
  full: { width: 760, height: 536 },
}

export type View = keyof typeof SIZES

/** What the preload script puts on `window.gearFrame`: the window around the gear shift. */
export type FrameApi = {
  /** Whether the pointer is over something drawn; elsewhere clicks pass through. */
  setSolid: (isSolid: boolean) => void
  /** Sizes the window to what is showing. */
  setView: (view: View) => void
}
