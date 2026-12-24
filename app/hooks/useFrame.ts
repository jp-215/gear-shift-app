import { useEffect } from 'react'
import type { View } from '../../shared/frame'
import { frame } from '../services/frame'

/**
 * Sizes the window to what is showing, and lets clicks through where nothing is drawn.
 */
export function useFrame(view: View) {
  useEffect(() => frame.setView(view), [view])

  useEffect(() => {
    let wasSolid: boolean | undefined
    const onMove = (event: MouseEvent) => {
      const isSolid = event.target instanceof Element && event.target.closest('.solid') !== null
      if (isSolid === wasSolid || (event.buttons !== 0 && wasSolid)) return
      wasSolid = isSolid
      frame.setSolid(isSolid)
    }
    addEventListener('mousemove', onMove)
    return () => removeEventListener('mousemove', onMove)
  }, [])
}
