/** What the preload script puts on `window.gearFrame`: the window around the shifter. */
export type FrameApi = {
  /** Makes room for the Remix chat, or takes it back. */
  setWide: (isWide: boolean) => void
  /** Whether the pointer is over something drawn; elsewhere clicks pass through. */
  setSolid: (isSolid: boolean) => void
}
