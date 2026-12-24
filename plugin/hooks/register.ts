import type { EngineInterface, Register, SessionMessage } from 'claude-code'

// The app may only name a gear; what a gear runs is decided here.
const GEARS: Record<string, { alias: string; model: string }> = {
  '1': { alias: 'haiku', model: 'claude-haiku-5-5' },
  '2': { alias: 'sonnet', model: 'claude-sonnet-5-6' },
  '3': { alias: 'opus', model: 'claude-opus-5-6' },
  '4': { alias: 'fable', model: 'claude-fable-5-2' },
}
const TICK_MS = 1000
// The longest a plugin's stream may live; the next tick opens another.
const STREAM_MS = 600_000

type Shift = { id: string; gear: string; isReverse: boolean }

let socketPath = ''
// Fixed for the life of the process, so a /clear keeps the same link.
let linkId = ''
let cwd = ''
let status = 'idle'
let lastActive = 0
let isLinked = false
let isShifting = false
let wanted: Shift | undefined
let lastSent = ''

async function post($: EngineInterface, path: string, body: object) {
  await $.http.fetch(`http://gear-shift${path}`, {
    method: 'POST',
    socketPath,
    timeoutMs: 3000,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ linkId, ...body }),
  })
}

async function report($: EngineInterface) {
  const state = { cwd, status, lastActive, model: await $.session.model() }
  const text = JSON.stringify(state)
  if (text === lastSent) return
  await post($, '/state', state)
  lastSent = text
}

function reason(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

// A slash command and its output are kept as user rows too.
function isPrompt(row: SessionMessage) {
  return row.role === 'user' && !row.toolResults?.length && !/^\s*(<|$)/.test(row.text)
}

// Drops the last prompt and all that followed it. Files stay as they are.
async function rewind($: EngineInterface) {
  while (status !== 'idle') await $.clock.sleep(300)
  try {
    const id = await $.session.id()
    const rows = await $.session.messages({ id })
    if ('deny' in rows) return 'Could not read the conversation'
    const last = rows.findLastIndex(isPrompt)
    // The engine keeps at least one row in a rewind.
    if (last < 1) return 'Nothing earlier to rewind to'
    const loaded = await $.session.load({ id, messages: rows.slice(0, last) })
    return loaded.skip ?? 'Rewound your last prompt'
  } catch (error) {
    return `Could not rewind: ${reason(error)}`
  }
}

// One command at a time; shifts made meanwhile collapse into the latest.
async function drive($: EngineInterface) {
  if (isShifting) return
  isShifting = true
  try {
    while (wanted) {
      const { id, gear, isReverse } = wanted
      wanted = undefined
      const target = GEARS[gear]
      if (!target) continue
      let message = ''
      try {
        if (!(await $.session.model()).startsWith(target.model)) {
          const ran = await $.command.run({ command: 'model', args: target.alias })
          message = ran.text ?? ''
        }
      } catch (error) {
        message = reason(error)
      }
      const model = await $.session.model()
      const isDone = model.startsWith(target.model)
      if (isDone && isReverse) message = await rewind($)
      await report($).catch(() => {})
      await post($, '/shifted', { id, gear, model, isDone, message }).catch(
        () => {},
      )
    }
  } finally {
    isShifting = false
  }
}

async function listen($: EngineInterface) {
  if (isLinked) return
  isLinked = true
  try {
    lastSent = ''
    await report($)
    let buffer = ''
    const feed = $.http.stream(
      `http://gear-shift/events?link=${encodeURIComponent(linkId)}`,
      { socketPath, timeoutMs: STREAM_MS },
    )
    for await (const piece of feed) {
      buffer += 'text' in piece ? (piece.text ?? '') : ''
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        if (!line) continue
        const sent = JSON.parse(line)
        if (sent.type !== 'shift') continue
        wanted = {
          id: String(sent.id),
          gear: String(sent.gear),
          isReverse: sent.isReverse === true,
        }
        void drive($)
      }
    }
  } catch {
    // The app is not running, or it quit: the next tick tries again.
  } finally {
    isLinked = false
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    const home = await $.env.get('HOME')
    if (!e.isInteractive || !home) return started

    socketPath =
      (await $.env.get('GEAR_SHIFT_SOCKET')) ?? `${home}/.gear-shift/gear.sock`
    linkId = await $.session.id()
    cwd = e.cwd
    lastActive = await $.clock.now()
    $.clock.every(TICK_MS, () => {
      if (isLinked) void report($).catch(() => {})
      else void listen($)
    })
    return started
  })

  on('prompt.submit', async ($, e, next) => {
    lastActive = await $.clock.now()
    return next(e)
  })

  on('session.state', async ($, e, next) => {
    status = e.status
    if (isLinked) void report($).catch(() => {})
    return next(e)
  })

  // Only a person leaving is a certain end. A /clear, a resume or a restart
  // goes on, and the app notices a killed process by its dropped stream.
  on('session.end', async ($, e, next) => {
    if (isLinked && e.reason === 'prompt_input_exit') {
      await post($, '/bye', {}).catch(() => {})
    }
    return next(e)
  })
}
