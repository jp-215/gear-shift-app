import type { FrameApi } from '../../shared/frame'

declare global {
  interface Window {
    gearFrame: FrameApi
  }
}

/** The desktop window around the shifter. */
export const frame: FrameApi = {
  setWide: isWide => window.gearFrame.setWide(isWide),
  setSolid: isSolid => window.gearFrame.setSolid(isSolid),
}
