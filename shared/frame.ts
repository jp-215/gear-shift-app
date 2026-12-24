/** The window, which the cockpit fills. */
export const FRAME = { width: 760, height: 536 }

/** What the preload script puts on `window.gearFrame`: the window around the cockpit. */
export type FrameApi = {
  /** Whether the pointer is over something drawn; elsewhere clicks pass through. */
  setSolid: (isSolid: boolean) => void
}
