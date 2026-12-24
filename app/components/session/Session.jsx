import './Session.css'

/** @import { SessionView } from '../../../shared/link' */

/**
 * The session the stick drives, or how to connect one. Beside the gear shift alone it is a dropdown.
 *
 * @param {{
 *   sessions: SessionView[]
 *   attached?: SessionView
 *   hasEnded: boolean
 *   isShifting: boolean
 *   isCompact?: boolean
 *   onAttach: (id: string) => void
 * }} props
 */
export function Session({ sessions, attached, hasEnded, isShifting, isCompact, onAttach }) {
  if (hasEnded) return null
  const options = sessions.map(({ id, folder }) => (
    <option key={id} value={id}>
      {folder} ({id.slice(0, 4)})
    </option>
  ))
  if (isCompact) {
    return (
      <select
        className="picker solid"
        aria-label="Session"
        title={
          sessions.length
            ? 'The Claude Code session the stick drives'
            : 'Already open? Type /reload-plugins there. First time: run npm run connect'
        }
        value={attached?.id ?? ''}
        disabled={sessions.length === 0 || isShifting}
        onChange={event => onAttach(event.target.value)}
      >
        {!attached && (
          <option value="">{sessions.length ? 'Choose a session' : 'No Claude Code session'}</option>
        )}
        {options}
      </select>
    )
  }
  if (!attached) {
    return (
      <div className="session solid">
        Already open? Type <code>/reload-plugins</code> there
        <small>
          First time: run <code>npm run connect</code> in this project
        </small>
      </div>
    )
  }
  return (
    <div className="session solid">
      Driving{' '}
      {sessions.length > 1 ? (
        <select
          aria-label="Session"
          value={attached.id}
          disabled={isShifting}
          onChange={event => onAttach(event.target.value)}
        >
          {options}
        </select>
      ) : (
        attached.folder
      )}
      <small>New sessions will also start in the gear you pick</small>
    </div>
  )
}
