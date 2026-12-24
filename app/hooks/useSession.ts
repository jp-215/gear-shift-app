import { useEffect, useState } from 'react'
import type { LinkView } from '../../shared/link'
import { session } from '../services/session'

/** The open sessions, and the one the stick drives. */
export function useSession() {
  const [view, setView] = useState<LinkView>({ sessions: [], hasEnded: false })
  useEffect(() => {
    let isCurrent = true
    const stop = session.onView(next => {
      isCurrent = false
      setView(next)
    })
    // Anything pushed while this was asked is newer than its answer.
    void session.view().then(first => {
      if (isCurrent) setView(first)
    })
    return () => {
      isCurrent = false
      stop()
    }
  }, [])
  return view
}
