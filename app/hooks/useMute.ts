import { useCallback, useState } from 'react'

const MUTED = 'gear-shift:muted'

export function useMute() {
  const [isMuted, setMuted] = useState(() => localStorage.getItem(MUTED) === 'yes')
  const toggleMute = () => {
    localStorage.setItem(MUTED, isMuted ? 'no' : 'yes')
    setMuted(!isMuted)
  }
  const play = useCallback(
    (sound: () => void) => {
      if (!isMuted) sound()
    },
    [isMuted],
  )
  return { isMuted, toggleMute, play }
}
