import { Controls } from './components/controls/Controls'
import { Session } from './components/session/Session'
import { Shift } from './components/shift/Shift'
import { Status } from './components/status/Status'
import { Tach } from './components/tach/Tach'
import { useMute } from './hooks/useMute'
import { useSession } from './hooks/useSession'
import { useShifter } from './hooks/useShifter'
import { session } from './services/session'

export function App() {
  const { sessions, attached, hasEnded } = useSession()
  const { isMuted, toggleMute, play } = useMute()
  const { state, at, isHeld, shift, grab, drag, release } = useShifter(attached, play)
  const isShifting = state.pending !== undefined

  return (
    <main className="console">
      <Controls isMuted={isMuted} onToggleMute={toggleMute} onClose={() => window.close()} />
      <Tach gear={state.engaged} model={attached?.model} isShifting={isShifting} />
      <Status state={state} attached={attached} hasEnded={hasEnded} />
      <Shift
        at={at}
        engaged={state.engaged}
        isDisabled={!attached}
        isHeld={isHeld}
        onGrab={grab}
        onDrag={drag}
        onRelease={release}
        onPick={gear => void shift(gear)}
      />
      <Session
        sessions={sessions}
        attached={attached}
        hasEnded={hasEnded}
        isShifting={isShifting}
        onAttach={id => void session.attach(id)}
      />
    </main>
  )
}
