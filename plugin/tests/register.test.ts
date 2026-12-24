// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Body = Record<string, unknown>
type Handler = (
  $: unknown,
  e: Record<string, unknown>,
  next: (e: unknown) => Promise<unknown>,
) => Promise<unknown>

const OPUS = 'claude-opus-5-6'
const HAIKU = 'claude-haiku-5-5'

// Lets the promises a handler left running settle.
async function settle() {
  for (let i = 0; i < 50; i++) await Promise.resolve()
}

function counts(model: string, input: number, output: number, read = 0, written = 0) {
  return {
    model,
    input_tokens: input,
    output_tokens: output,
    cache_read_input_tokens: read,
    cache_creation_input_tokens: written,
  }
}

// A linked session: the plugin registered, started and its first tick run.
async function link() {
  vi.resetModules()
  const { register } = await import('../hooks/register')
  const handlers: Record<string, Handler> = {}
  const posts: { path: string; body: Body }[] = []
  let tick = () => {}
  const $ = {
    env: { get: async (name: string) => (name === 'HOME' ? '/home/me' : undefined) },
    session: { id: async () => 'link-1', model: async () => OPUS },
    clock: {
      now: async () => 1000,
      every: (_ms: number, run: () => void) => {
        tick = run
      },
    },
    http: {
      fetch: async (url: string, init: { body: string }) => {
        posts.push({
          path: url.replace('http://gear-shift', ''),
          body: JSON.parse(init.body) as Body,
        })
      },
      // Never ends, so the plugin stays linked.
      stream: async function* () {
        await new Promise(() => {})
        yield { text: '' }
      },
    },
  }
  const on = (name: string, handler: Handler) => {
    handlers[name] = handler
    return { catch: () => {} }
  }
  register(on as never, {} as never)

  const fire = async (name: string, e: Record<string, unknown>, result: unknown = {}) => {
    const handler = handlers[name]
    if (!handler) throw new Error(`no ${name} hook`)
    await handler($, e, async () => result)
    await settle()
  }
  const turn = (e: Record<string, unknown>) =>
    fire('turn.complete', { reason: 'answer', answer: '', ...e }, { text: '' })
  const states = () => posts.filter(one => one.path === '/state').map(one => one.body)
  const last = () => states().at(-1)

  await fire('session.start', { isInteractive: true, cwd: '/w' })
  tick()
  await settle()
  return { turn, states, last }
}

describe('token usage', () => {
  let session: Awaited<ReturnType<typeof link>>

  beforeEach(async () => {
    session = await link()
  })

  it('reports no usage before the first turn', () => {
    expect(session.states()).toHaveLength(1)
    expect(session.last()).toEqual({
      linkId: 'link-1',
      cwd: '/w',
      status: 'idle',
      lastActive: 1000,
      model: OPUS,
      usage: [],
    })
  })

  it('sums the turns of one model', async () => {
    await session.turn({ usage: counts(OPUS, 100, 20) })
    expect(session.last()?.usage).toEqual([
      { model: OPUS, input: 100, output: 20, total: 120 },
    ])
    await session.turn({ usage: counts(OPUS, 50, 5) })
    expect(session.last()?.usage).toEqual([
      { model: OPUS, input: 150, output: 25, total: 175 },
    ])
  })

  it("adds a subagent's turn on another model as a second entry", async () => {
    await session.turn({ usage: counts(OPUS, 100, 20) })
    await session.turn({ agentId: 'x', usage: counts(HAIKU, 30, 7) })
    expect(session.last()?.usage).toEqual([
      { model: OPUS, input: 100, output: 20, total: 120 },
      { model: HAIKU, input: 30, output: 7, total: 37 },
    ])
  })

  it("adds a subagent's turn on the same model to its entry", async () => {
    await session.turn({ usage: counts(OPUS, 100, 20) })
    await session.turn({ agentId: 'x', usage: counts(OPUS, 30, 7) })
    expect(session.last()?.usage).toEqual([
      { model: OPUS, input: 130, output: 27, total: 157 },
    ])
  })

  it('counts cache reads and writes as input', async () => {
    await session.turn({ usage: counts(OPUS, 10, 4, 300, 50) })
    expect(session.last()?.usage).toEqual([
      { model: OPUS, input: 360, output: 4, total: 364 },
    ])
  })

  it('reads a missing count as zero', async () => {
    await session.turn({ usage: { model: OPUS, input_tokens: 10, output_tokens: 4 } })
    expect(session.last()?.usage).toEqual([
      { model: OPUS, input: 10, output: 4, total: 14 },
    ])
  })

  it('changes nothing for a turn with no usage', async () => {
    await session.turn({ usage: counts(OPUS, 100, 20) })
    const sent = session.states().length
    await session.turn({ reason: 'aborted' })
    await session.turn({ agentId: 'x', reason: 'error' })
    expect(session.states()).toHaveLength(sent)
    expect(session.last()?.usage).toEqual([
      { model: OPUS, input: 100, output: 20, total: 120 },
    ])
  })

  it('keeps total equal to input plus output', async () => {
    await session.turn({ usage: counts(OPUS, 11, 3, 7, 5) })
    await session.turn({ agentId: 'x', usage: counts(HAIKU, 2, 9, 1) })
    await session.turn({ usage: counts(OPUS, 40, 8) })
    const usage = session.last()?.usage as { input: number; output: number; total: number }[]
    expect(usage).toHaveLength(2)
    for (const one of usage) expect(one.total).toBe(one.input + one.output)
  })
})
