import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Remix } from './Remix'

/** @import { Remix as Brief } from '../../../shared/link' */

const box = () => /** @type {HTMLTextAreaElement} */ (screen.getByRole('textbox'))
const sendButton = () => screen.getByRole('button', { name: 'Send to the team' })

test('Enter sends the brief and clears the box; Shift+Enter does not', async () => {
  const onSend = vi.fn(async () => ({ isDone: true, message: '' }))
  render(<Remix isAsking={false} onSend={onSend} />)
  fireEvent.change(box(), { target: { value: '  three taglines ' } })
  fireEvent.keyDown(box(), { key: 'Enter', shiftKey: true })
  expect(onSend).not.toHaveBeenCalled()
  fireEvent.keyDown(box(), { key: 'Enter' })
  expect(onSend).toHaveBeenCalledExactlyOnceWith('three taglines')
  await waitFor(() => expect(box().value).toBe(''))
})

test('a brief that was refused stays in the box, with the reason', async () => {
  render(<Remix isAsking={false} onSend={async () => ({ isDone: false, message: 'Not connected' })} />)
  fireEvent.change(box(), { target: { value: 'taglines' } })
  fireEvent.click(sendButton())
  expect(await screen.findByText('Not connected')).toBeTruthy()
  expect(box().value).toBe('taglines')
})

test('it shows the team, and takes no second brief while it works', () => {
  /** @type {Brief} */
  const remix = {
    id: 'x',
    brief: 'taglines',
    status: 'working',
    replies: [],
    team: [
      { id: 'p', role: 'planner', task: 'Plan taglines', status: 'done' },
      { id: 'b', role: 'builder', task: 'Write taglines', status: 'working' },
    ],
  }
  const onSend = vi.fn()
  const { rerender } = render(<Remix remix={remix} isAsking={false} onSend={onSend} />)
  expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual([
    'planner Plan taglinesDone',
    'builder Write taglinesWorking',
  ])
  fireEvent.change(box(), { target: { value: 'more' } })
  fireEvent.keyDown(box(), { key: 'Enter' })
  expect(onSend).not.toHaveBeenCalled()
  rerender(<Remix remix={remix} isAsking onSend={onSend} />)
  expect(screen.getByText('Claude needs an answer from you in the terminal.')).toBeTruthy()
  rerender(<Remix remix={{ ...remix, status: 'done' }} isAsking={false} onSend={onSend} />)
  expect(screen.getByText('All done. The full answer is in your terminal.')).toBeTruthy()
  expect(sendButton().hasAttribute('disabled')).toBe(false)
})

test('before a brief, the three of the team are introduced', () => {
  const { container } = render(<Remix isAsking={false} onSend={vi.fn()} />)
  expect([...container.querySelectorAll('figcaption')].map(name => name.textContent)).toEqual([
    'planner',
    'builder',
    'reviewer',
  ])
  expect(container.querySelectorAll('.mascot')).toHaveLength(3)
})

test('the replies show as a conversation, with earlier briefs above', () => {
  /** @type {Brief} */
  const first = { id: '1', brief: 'taglines', status: 'done', team: [], replies: ['Three taglines.'] }
  const second = { ...first, id: '2', brief: 'shorter', replies: ['Here they are, shorter.'] }
  const { container } = render(<Remix remix={second} past={[first]} isAsking={false} onSend={vi.fn()} />)
  expect([...container.querySelectorAll('.talk p')].map(line => line.textContent)).toEqual([
    'taglines',
    'Three taglines.',
    'shorter',
    'Here they are, shorter.',
  ])
})

test('a plugin too old to send replies still shows its team', () => {
  /** @type {Brief} */
  const remix = { id: 'x', brief: 'taglines', status: 'done', team: [] }
  const { rerender } = render(<Remix remix={remix} past={[remix]} isAsking={false} onSend={vi.fn()} />)
  rerender(<Remix remix={{ ...remix, id: 'y' }} past={[remix]} isAsking={false} onSend={vi.fn()} />)
  expect(screen.getByText(/older Gear Shift plugin/)).toBeTruthy()
})

test("each member's report shows in the chat", () => {
  /** @type {Brief} */
  const remix = {
    id: 'x',
    brief: 'hello',
    status: 'done',
    replies: [],
    team: [{ id: 'p', role: 'planner', task: 'Plan hello', status: 'done', report: 'Say hello back.' }],
  }
  render(<Remix remix={remix} isAsking={false} onSend={vi.fn()} />)
  expect(screen.getByText('Say hello back.')).toBeTruthy()
})
