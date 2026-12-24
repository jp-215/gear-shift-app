import { randomUUID } from 'node:crypto'
import { chmodSync, mkdirSync, rmSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { basename, dirname } from 'node:path'
import type { ForwardGear } from '../../shared/gears'
import type { LinkView, ModelTokens, Remix, SessionView, ShiftResult } from '../../shared/link'

type Session = SessionView & {
  lastActive: number
  stream?: ServerResponse
  /** Runs while no stream is open; the session is over when it fires. */
  goodbye?: NodeJS.Timeout
}

type Options = {
  socketPath: string
  onView: (view: LinkView) => void
  onEnd: () => void
  /** How long a dropped session has to come back: a reload or a stream's renewal. */
  graceMs?: number
  /** How long to let sessions report before picking the most recent one. */
  gatherMs?: number
}

const MAX_BODY = 256 * 1024
const MAX_PAST = 10

/** The plugin's totals, with nothing in them the window cannot show. */
const readUsage = (entries: unknown[]): ModelTokens[] =>
  entries.flatMap(entry => {
    if (typeof entry !== 'object' || entry === null) return []
    const { model, input, output } = entry as Record<string, unknown>
    const tokens = { input: Number(input) || 0, output: Number(output) || 0 }
    return [{ model: String(model), ...tokens, total: tokens.input + tokens.output }]
  })

/** The app's end of the link: every Claude Code session's plugin calls in here. */
export function openLink(options: Options) {
  const { socketPath, onView, onEnd, graceMs = 6000, gatherMs = 1500 } = options
  const sessions = new Map<string, Session>()
  const shifts = new Map<string, { sessionId: string; settle: (result: ShiftResult) => void }>()
  let attachedId: string | undefined
  let gathering: NodeJS.Timeout | undefined
  let hasEnded = false

  const show = ({ id, folder, model, status, remix, past, usage }: Session): SessionView => ({
    id,
    folder,
    model,
    status,
    remix,
    past,
    usage,
  })
  const view = (): LinkView => {
    const attached = attachedId ? sessions.get(attachedId) : undefined
    return {
      sessions: [...sessions.values()].map(show),
      attached: attached && show(attached),
      hasEnded,
    }
  }
  const changed = () => onView(view())

  const pickLatest = () => {
    gathering = undefined
    const latest = [...sessions.values()].sort((a, b) => b.lastActive - a.lastActive)[0]
    if (attachedId || !latest) return
    attachedId = latest.id
    changed()
  }

  const end = (id: string) => {
    const session = sessions.get(id)
    if (!session) return
    clearTimeout(session.goodbye)
    sessions.delete(id)
    session.stream?.end()
    for (const [shiftId, shift] of shifts) {
      if (shift.sessionId !== id) continue
      shifts.delete(shiftId)
      shift.settle({ isDone: false, message: 'The session closed' })
    }
    if (id === attachedId) {
      attachedId = undefined
      hasEnded = true
      changed()
      onEnd()
    } else changed()
  }

  const expectBack = (session: Session) => {
    clearTimeout(session.goodbye)
    session.goodbye = setTimeout(() => end(session.id), graceMs)
  }

  const listen = (id: string, response: ServerResponse) => {
    const session = sessions.get(id)
    if (!session) return void response.writeHead(404).end()
    clearTimeout(session.goodbye)
    session.stream?.end()
    session.stream = response
    response.writeHead(200, { 'content-type': 'application/x-ndjson' })
    response.write('{"type":"hello"}\n')
    response.on('close', () => {
      if (session.stream !== response) return
      session.stream = undefined
      if (sessions.has(id)) expectBack(session)
    })
  }

  const receive = (path: string, body: Record<string, unknown>) => {
    const id = String(body.linkId)
    if (path === '/bye') return end(id)
    if (path === '/shifted') {
      const shift = shifts.get(String(body.id))
      shifts.delete(String(body.id))
      return shift?.settle({ isDone: body.isDone === true, message: String(body.message ?? '') })
    }
    if (path === '/remix') {
      const session = sessions.get(id)
      const remix = body.remix as Remix
      // A report on an earlier brief is too late to matter.
      if (!session?.remix || session.remix.id !== remix.id) return
      session.remix = remix
      return changed()
    }
    const isNew = !sessions.has(id)
    const session: Session = sessions.get(id) ?? { id, folder: '', model: '', status: 'idle', lastActive: 0 }
    session.folder = basename(String(body.cwd))
    session.model = String(body.model)
    session.status = body.status === 'busy' || body.status === 'waiting' ? body.status : 'idle'
    session.lastActive = Number(body.lastActive) || 0
    // Running totals, not a change: they replace what was held. An older plugin sends none.
    if (Array.isArray(body.usage)) session.usage = readUsage(body.usage)
    sessions.set(id, session)
    if (isNew) expectBack(session)
    if (!attachedId && !hasEnded) gathering ??= setTimeout(pickLatest, gatherMs)
    changed()
  }

  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    const url = new URL(request.url ?? '/', 'http://gear-shift')
    if (request.method === 'GET' && url.pathname === '/events') {
      return listen(url.searchParams.get('link') ?? '', response)
    }
    const isKnown = ['/state', '/shifted', '/remix', '/bye'].includes(url.pathname)
    if (request.method !== 'POST' || !isKnown) return void response.writeHead(404).end()
    let text = ''
    for await (const chunk of request) {
      text += chunk
      if (text.length > MAX_BODY) return void response.writeHead(413).end()
    }
    receive(url.pathname, JSON.parse(text))
    response.end('{}')
  }

  // Only this user may reach the socket: the folder is closed to everyone else.
  const folder = dirname(socketPath)
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  chmodSync(folder, 0o700)
  rmSync(socketPath, { force: true })
  const server = createServer((request, response) => {
    handle(request, response).catch(() => response.writeHead(400).end())
  })
  const ready = new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(socketPath, resolve)
  })

  return {
    ready,
    view,
    attach(id: string) {
      if (!sessions.has(id)) return
      attachedId = id
      changed()
    },
    shift(gear: ForwardGear) {
      const stream = attachedId ? sessions.get(attachedId)?.stream : undefined
      if (!attachedId || !stream) {
        return Promise.resolve({ isDone: false, message: 'Not connected to Claude' })
      }
      const id = randomUUID()
      const sessionId = attachedId
      return new Promise<ShiftResult>(settle => {
        shifts.set(id, { sessionId, settle })
        stream.write(`${JSON.stringify({ type: 'shift', id, gear })}\n`)
      })
    },
    remix(brief: string): ShiftResult {
      const session = attachedId ? sessions.get(attachedId) : undefined
      if (!session?.stream) return { isDone: false, message: 'Not connected to Claude' }
      if (session.remix?.status === 'working') {
        return { isDone: false, message: 'The team is still on the last brief' }
      }
      const id = randomUUID()
      if (session.remix) session.past = [...(session.past ?? []), session.remix].slice(-MAX_PAST)
      session.remix = { id, brief, status: 'working', team: [], replies: [] }
      session.stream.write(`${JSON.stringify({ type: 'remix', id, brief })}\n`)
      changed()
      return { isDone: true, message: '' }
    },
    close() {
      clearTimeout(gathering)
      for (const session of sessions.values()) clearTimeout(session.goodbye)
      sessions.clear()
      server.close()
      server.closeAllConnections()
    },
  }
}
