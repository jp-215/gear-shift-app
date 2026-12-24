import './Controls.css'

/** @param {{ isMuted: boolean, onToggleMute: () => void, onClose: () => void }} props */
export function Controls({ isMuted, onToggleMute, onClose }) {
  return (
    <header className="controls">
      <button type="button" onClick={onToggleMute} aria-pressed={isMuted}>
        {isMuted ? 'Sound off' : 'Sound on'}
      </button>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </header>
  )
}
