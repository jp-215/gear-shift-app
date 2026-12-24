import './Session.css'

/** @import { SessionView } from '../../../shared/link' */

/**
 * The session the stick drives, or how to connect one.
 *
 * @param {{
 *   sessions: SessionView[]
 *   attached?: SessionView
 *   hasEnded: boolean
 *   isShifting: boolean
 *   onAttach: (id: string) => void
 * }} props
 */
export function Session({ sessions, attached, hasEnded, isShifting, onAttach }) {
  if (hasEnded) return null
  if (!attached) {
    return (
      <div className="session solid">
        Session already open? Type <code>/reload-plugins</code> in it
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
          {sessions.map(({ id, folder }) => (
            <option key={id} value={id}>
              {folder} ({id.slice(0, 4)})
            </option>
          ))}
        </select>
      ) : (
        attached.folder
      )}
      <small>New sessions will also start in the gear you pick</small>
    </div>
  )
}
