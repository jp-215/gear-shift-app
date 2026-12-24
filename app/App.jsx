import { useState } from 'react'
import { Cockpit } from './components/cockpit/Cockpit'
import { Remix } from './components/remix/Remix'
import { Session } from './components/session/Session'
import { Shift } from './components/shift/Shift'
import { Status } from './components/status/Status'
import { useFrame } from './hooks/useFrame'
import { useMute } from './hooks/useMute'
import { useSession } from './hooks/useSession'
import { useShifter } from './hooks/useShifter'
import { session } from './services/session'

export function App() {
  const { sessions, attached, hasEnded } = useSession()
  const { isMuted, toggleMute, play } = useMute()
  const { state, slot, at, isHeld, shift, grab, drag, release } = useShifter(attached, play)
  const isRemixing = attached !== undefined && state.isRemix === true
  // The simulation is optional; the Remix chat needs it on screen.
  const [isSimulating, setSimulating] = useState(false)
  const isFull = isSimulating || isRemixing
  useFrame(isFull)

  const gate = (
    <Shift
      at={at}
      engaged={slot}
      isDisabled={!attached}
      isHeld={isHeld}
      onGrab={grab}
      onDrag={drag}
      onRelease={release}
      onPick={gear => void shift(gear)}
    />
  )

  if (!isFull) {
    return (
      <main className="compact">
        {gate}
        <button type="button" className="expand solid" onClick={() => setSimulating(true)}>
          Show full screen
        </button>
      </main>
    )
  }

  return (
    <Cockpit
      gear={slot}
      model={state.engaged}
      onHide={isRemixing ? undefined : () => setSimulating(false)}
    >
      {isRemixing && (
        <Remix remix={attached.remix} isAsking={attached.status === 'waiting'} onSend={session.remix} />
      )}
      {gate}
      <Status
        state={state}
        attached={attached}
        hasEnded={hasEnded}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        onClose={() => window.close()}
      />
      <Session
        sessions={sessions}
        attached={attached}
        hasEnded={hasEnded}
        isShifting={state.pending !== undefined}
        onAttach={id => void session.attach(id)}
      />
    </Cockpit>
  )
}
