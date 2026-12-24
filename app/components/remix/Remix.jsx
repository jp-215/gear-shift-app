import { useState } from 'react'
import './Remix.css'

/** @import { FormEvent, KeyboardEvent } from 'react' */
/** @import { Remix as Brief, ShiftResult, TeamMember } from '../../../shared/link' */

/** @type {Record<TeamMember['status'], string>} */
const PROGRESS = { working: 'Working', done: 'Done', failed: 'Failed' }

/**
 * @param {Brief} remix
 * @param {boolean} isAsking
 */
function describe({ status, team, problem }, isAsking) {
  if (status === 'done') return 'All done. The full answer is in your terminal.'
  if (status === 'stopped') return 'Stopped. What was finished is in your terminal.'
  if (status === 'failed') return problem ?? 'Something went wrong. Your terminal has the details.'
  if (isAsking) return 'Claude needs an answer from you in the terminal.'
  return team.length ? "I've put a sub team on this:" : 'On it. Getting the team together…'
}

/**
 * The chat that briefs the sub team and shows how far it is.
 *
 * @param {{
 *   remix?: Brief
 *   isAsking: boolean
 *   onSend: (brief: string) => Promise<ShiftResult>
 * }} props
 */
export function Remix({ remix, isAsking, onSend }) {
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  const isWorking = remix?.status === 'working'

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
        <h1>Remix with a sub team</h1>
        <div className="talk" aria-live="polite">
          {remix ? (
            <>
              <p className="brief">{remix.brief}</p>
              <p>{describe(remix, isAsking)}</p>
              <ul>
                {remix.team.map(({ id, role, task, status }) => (
                  <li key={id} className={status}>
                    <img src="./artifacts/claude.svg" alt="" />
                    <span>
                      <strong>{role}</strong>
                      {task}
                    </span>
                    <em>{PROGRESS[status]}</em>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="hint">
              Tell Claude what you want. It splits the work between a team and brings back one answer.
            </p>
          )}
        </div>
        <form onSubmit={submit}>
          <label>
            {problem || (isWorking ? 'The team is busy with your brief' : remix ? 'Next brief' : 'Your prompt')}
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
