import { Fragment, useEffect, useRef, useState } from 'react'
import { Mascot, TEAM } from './Mascot'
import './Remix.css'

/** @import { FormEvent, KeyboardEvent } from 'react' */
/** @import { Remix as Brief, ShiftResult, TeamMember } from '../../../shared/link' */

/** @type {Record<TeamMember['status'], string>} */
const PROGRESS = { working: 'Working', done: 'Done', failed: 'Failed' }

/**
 * @param {Brief} remix
 * @param {boolean} isAsking
 */
function describe({ status, team, problem, replies }, isAsking) {
  if (status === 'done' && !replies) {
    return 'This session has an older Gear Shift plugin, so its answer stays in the terminal. Quit that Claude session and start it again.'
  }
  if (status === 'done') return 'All done. The full answer is in your terminal.'
  if (status === 'stopped') return 'Stopped. What was finished is in your terminal.'
  if (status === 'failed') return problem ?? 'Something went wrong. Your terminal has the details.'
  if (isAsking) return 'Claude needs an answer from you in the terminal.'
  return team.length ? "I've put a sub team on this:" : 'On it. Getting the team together…'
}

/**
 * The chat is plain text: drop the markdown marks Claude tends to add.
 *
 * @param {string} text
 */
const plain = text => text.replace(/\*\*|`|^#+ /gm, '')

/** @param {{ replies?: string[] }} props */
function Replies({ replies = [] }) {
  return replies.map((reply, index) => (
    <p key={index} className="reply">
      {plain(reply)}
    </p>
  ))
}

/**
 * The chat that briefs the sub team and shows how far it is.
 *
 * @param {{
 *   remix?: Brief
 *   past?: Brief[]
 *   isAsking: boolean
 *   onSend: (brief: string) => Promise<ShiftResult>
 * }} props
 */
export function Remix({ remix, past = [], isAsking, onSend }) {
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  const isWorking = remix?.status === 'working'
  const talk = useRef(/** @type {HTMLDivElement | null} */ (null))
  const said = remix?.replies?.length ?? 0

  // Keeps the newest message in view.
  useEffect(() => {
    if (talk.current) talk.current.scrollTop = talk.current.scrollHeight
  }, [remix?.id, said, remix?.status, remix?.team.length])

  const send = async () => {
    const brief = text.trim()
    if (!brief || isWorking) return
    const { isDone, message } = await onSend(brief)
    setProblem(isDone ? '' : message)
    if (isDone) setText('')
  }
  /** @param {FormEvent} event */
  const submit = event => {
    event.preventDefault()
    void send()
  }
  /** @param {KeyboardEvent} event */
  const enter = event => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    void send()
  }

  return (
    <section className="remix" aria-label="Remix chat">
      <div className="claude solid">
        <img src="./artifacts/claude.svg" alt="Claude" />
      </div>
      <div className="chat solid">
        {!remix && !past.length && <h1>Remix with a sub team</h1>}
        <div className="talk" aria-live="polite" ref={talk}>
          {past.map(earlier => (
            <Fragment key={earlier.id}>
              <p className="brief">{earlier.brief}</p>
              <Replies replies={earlier.replies} />
            </Fragment>
          ))}
          {remix ? (
            <>
              <p className="brief">{remix.brief}</p>
              {!(remix.status === 'done' && said) && <p>{describe(remix, isAsking)}</p>}
              <ul>
                {remix.team.map(({ id, role, task, status }) => (
                  <li key={id} className={status}>
                    <Mascot role={role.toLowerCase()} width={34} />
                    <span>
                      <strong>{role}</strong> {task}
                    </span>
                    <em>{PROGRESS[status]}</em>
                  </li>
                ))}
              </ul>
              {remix.team.map(
                ({ id, role, report }) =>
                  report && (
                    <div key={id} className="reply report">
                      <Mascot role={role.toLowerCase()} width={34} />
                      <strong>{role}</strong>
                      <p>{plain(report)}</p>
                    </div>
                  ),
              )}
              <Replies replies={remix.replies} />
            </>
          ) : (
            <>
              <p className="hint">
                Tell Claude what you want. It splits the work between a team and brings back one answer.
              </p>
              <div className="lineup">
                {TEAM.map(role => (
                  <figure key={role}>
                    <Mascot role={role} width={84} />
                    <figcaption>{role}</figcaption>
                  </figure>
                ))}
              </div>
            </>
          )}
        </div>
        <form onSubmit={submit}>
          <label>
            {problem || (isWorking ? 'The team is busy with your brief' : remix ? 'Next brief' : 'Message the team')}
            <textarea
              autoFocus
              rows={2}
              value={text}
              placeholder="Remix my landing page three ways"
              onChange={event => setText(event.target.value)}
              onKeyDown={enter}
            />
          </label>
          <button type="submit" aria-label="Send to the team" disabled={isWorking || !text.trim()}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 16V4M5 9l5-5 5 5" />
            </svg>
          </button>
        </form>
        <small>Shift to any other gear to leave Remix</small>
      </div>
    </section>
  )
}
