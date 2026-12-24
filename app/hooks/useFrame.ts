import { useEffect } from 'react'
import { frame } from '../services/frame'

/** Lets clicks through where nothing is drawn: outside the rounded corners. */
export function useFrame() {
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
