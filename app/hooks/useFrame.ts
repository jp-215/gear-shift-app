import { useEffect } from 'react'
import { frame } from '../services/frame'

/**
 * Sizes the window to the simulation or the gear shift, and lets clicks through where nothing is drawn.
 *
 * @param isFull whether the whole simulation is showing
 */
export function useFrame(isFull: boolean) {
  useEffect(() => frame.setFull(isFull), [isFull])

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
