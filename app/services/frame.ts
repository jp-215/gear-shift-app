import type { FrameApi } from '../../shared/frame'

declare global {
  interface Window {
    gearFrame: FrameApi
  }
}

/** The desktop window around the cockpit. */
export const frame: FrameApi = {
  setSolid: isSolid => window.gearFrame.setSolid(isSolid),
  setFull: isFull => window.gearFrame.setFull(isFull),
}
