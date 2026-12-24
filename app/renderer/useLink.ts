import { useEffect, useState } from 'react'
import type { LinkApi, LinkView } from '../shared/link'

declare global {
  interface Window {
    gearShift: LinkApi
  }
}

export const link = window.gearShift

export function useLink() {
  const [view, setView] = useState<LinkView>({ sessions: [], hasEnded: false })
  useEffect(() => {
    let isCurrent = true
    const stop = link.onView(next => {
      isCurrent = false
      setView(next)
    })
    // Anything pushed while this was asked is newer than its answer.
    void link.view().then(first => {
      if (isCurrent) setView(first)
    })
    return () => {
      isCurrent = false
      stop()
    }
  }, [])
  return view
}
