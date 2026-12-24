import type { LinkApi } from '../../shared/link'

declare global {
  interface Window {
    gearShift: LinkApi
  }
}

/** Every call the window makes to the open Claude Code session. */
export const session: LinkApi = {
  view: () => window.gearShift.view(),
  onView: listener => window.gearShift.onView(listener),
  attach: sessionId => window.gearShift.attach(sessionId),
  shift: gear => window.gearShift.shift(gear),
  remix: brief => window.gearShift.remix(brief),
}
