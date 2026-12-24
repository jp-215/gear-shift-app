import { useEffect } from 'react'
import { frame } from '../services/frame'

/** Fits the window to what is drawn, and lets clicks through where nothing is. */
export function useFrame(isWide: boolean) {
  useEffect(() => frame.setWide(isWide), [isWide])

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
