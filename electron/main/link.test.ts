// @vitest-environment node
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { LinkView } from '../../shared/link'
import { openLink } from './link'

let folder: string
let socketPath: string
let link: ReturnType<typeof openLink>
const onEnd = vi.fn()
const seen: LinkView[] = []

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'gear-'))
  socketPath = join(folder, 'run', 'gear.sock')
  onEnd.mockClear()
  seen.length = 0
  link = openLink({ socketPath, onEnd, onView: view => seen.push(view), graceMs: 150, gatherMs: 400 })
  await link.ready
})

afterEach(() => {
  link.close()
  rmSync(folder, { recursive: true })
})

const post = (path: string, body: object | string) =>
  new Promise<number>((resolve, reject) => {
    const call = request({ socketPath, path, method: 'POST' }, response => {
      response.resume()
      resolve(response.statusCode ?? 0)
    })
    call.on('error', reject)
    call.end(typeof body === 'string' ? body : JSON.stringify(body))
  })

/** A stand-in for the plugin in one session. */
async function enter(linkId: string, model: string, lastActive = 1) {
  const report = (more: object = {}) =>
    post('/state', { linkId, cwd: `/work/${linkId}`, model, status: 'idle', lastActive, ...more })
  await report()
  const lines: { type: string; id: string; gear: string; isReverse: boolean }[] = []
  const stream = request({ socketPath, path: `/events?link=${linkId}` }, response => {
    response.on('data', chunk => {
      for (const line of String(chunk).split('\n')) if (line) lines.push(JSON.parse(line))
    })
    response.on('error', () => {})
  })
  stream.on('error', () => {})
  stream.end()
  await vi.waitFor(() => expect(lines).toHaveLength(1))
  return { lines, report, drop: () => stream.destroy() }
}

const attachedTo = (id: string) => vi.waitFor(() => expect(link.view().attached?.id).toBe(id))

test('only this user can open the socket folder', () => {
  expect(statSync(join(folder, 'run')).mode & 0o777).toBe(0o700)
})

test('it attaches to the most recently used session', async () => {
  await enter('old', 'claude-haiku-5-5', 1)
  await enter('new', 'claude-opus-5-6', 2)
  await attachedTo('new')
  expect(link.view().attached).toEqual({
    id: 'new',
    folder: 'new',
    model: 'claude-opus-5-6',
    status: 'idle',
  })
})

test('a shift goes to the attached session and waits for its answer', async () => {
  const session = await enter('a', 'claude-opus-5-6')
  await attachedTo('a')
  const result = link.shift('1', true)
  await vi.waitFor(() => expect(session.lines).toHaveLength(2))
  const sent = session.lines[1]!
  expect(sent).toMatchObject({ type: 'shift', gear: '1', isReverse: true })
  await post('/shifted', { linkId: 'a', id: sent.id, isDone: true, message: 'ok' })
  expect(await result).toEqual({ isDone: true, message: 'ok' })
})

test('a model changed in the terminal reaches the window', async () => {
  const session = await enter('a', 'claude-opus-5-6')
  await attachedTo('a')
  await session.report({ model: 'claude-fable-5-2' })
  expect(seen.at(-1)?.attached?.model).toBe('claude-fable-5-2')
})

test('leaving the session ends the app and settles a waiting shift', async () => {
  await enter('a', 'claude-opus-5-6')
  await attachedTo('a')
  const result = link.shift('1', false)
  await post('/bye', { linkId: 'a' })
  expect(await result).toMatchObject({ isDone: false })
  expect(onEnd).toHaveBeenCalledOnce()
  expect(seen.at(-1)).toEqual({ sessions: [], attached: undefined, hasEnded: true })
})

test('a killed session ends the app after the grace time', async () => {
  const session = await enter('a', 'claude-opus-5-6')
  await attachedTo('a')
  session.drop()
  expect(onEnd).not.toHaveBeenCalled()
  await vi.waitFor(() => expect(onEnd).toHaveBeenCalledOnce())
})

test('a session that comes straight back is kept', async () => {
  const session = await enter('a', 'claude-opus-5-6')
  await attachedTo('a')
  session.drop()
  await enter('a', 'claude-opus-5-6')
  await new Promise(done => setTimeout(done, 250))
  expect(onEnd).not.toHaveBeenCalled()
  expect(link.view().attached?.id).toBe('a')
})

test('another session closing changes nothing for this one', async () => {
  await enter('a', 'claude-opus-5-6', 2)
  await enter('b', 'claude-opus-5-6', 1)
  await attachedTo('a')
  await post('/bye', { linkId: 'b' })
  expect(onEnd).not.toHaveBeenCalled()
  expect(link.view().sessions).toHaveLength(1)
})

test('nonsense is refused', async () => {
  expect(await post('/state', 'not json')).toBe(400)
  expect(await post('/elsewhere', {})).toBe(404)
  expect(await link.shift('1', false)).toMatchObject({ isDone: false })
})

test('a brief reaches the session once, and its team shows in the view', async () => {
  const session = await enter('a', 'claude-opus-5-6')
  await attachedTo('a')
  expect(link.remix('three taglines')).toMatchObject({ isDone: true })
  expect(link.remix('another')).toMatchObject({ isDone: false })
  await vi.waitFor(() => expect(session.lines).toHaveLength(2))
  const { id } = session.lines[1]!
  expect(session.lines[1]).toEqual({ type: 'remix', id, brief: 'three taglines' })

  const remix = { id, brief: 'three taglines', status: 'done', team: [] }
  await post('/remix', { linkId: 'a', remix: { ...remix, id: 'older' } })
  expect(link.view().attached?.remix?.status).toBe('working')
  await post('/remix', { linkId: 'a', remix })
  expect(link.view().attached?.remix).toEqual(remix)
  expect(link.remix('another')).toMatchObject({ isDone: true })
})
