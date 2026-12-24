import { useState } from 'react'
import { Cockpit } from './components/cockpit/Cockpit'
import { Remix } from './components/remix/Remix'
import { Session } from './components/session/Session'
import { Shift } from './components/shift/Shift'
import { Status } from './components/status/Status'
import { Usage } from './components/usage/Usage'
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
  // The simulation is optional, and Remix does not turn it on: its chat shows either way.
  const [isSimulating, setSimulating] = useState(false)
  useFrame(isSimulating ? 'full' : isRemixing ? 'remix' : 'gate')

  const chat = isRemixing && (
    <Remix remix={attached.remix} past={attached.past} isAsking={attached.status === 'waiting'} onSend={session.remix} />
  )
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

  const status = (
    <Status
      state={state}
      attached={attached}
      hasEnded={hasEnded}
      isMuted={isMuted}
      onToggleMute={toggleMute}
      onClose={() => window.close()}
    />
  )
  const chooser = {
    sessions,
    attached,
    hasEnded,
    isShifting: state.pending !== undefined,
    onAttach: (/** @type {string} */ id) => void session.attach(id),
  }

  if (!isSimulating) {
    return (
      <main className="compact">
        {chat}
        <div className="dock">
          {gate}
          <Session {...chooser} isCompact />
          {status}
          <Usage usage={attached?.usage} />
          <button type="button" className="expand solid" onClick={() => setSimulating(true)}>
            Show full screen
          </button>
        </div>
      </main>
    )
  }

  return (
    <Cockpit gear={slot} model={state.engaged} onHide={() => setSimulating(false)}>
      {chat}
      {gate}
      {status}
      <Session {...chooser} />
    </Cockpit>
  )
}
