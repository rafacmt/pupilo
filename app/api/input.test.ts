import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { notebook, route, topic } from './input'

const post = (body: unknown, ip = '10.0.0.1') =>
  new Request('http://test/api/x', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify(body) })

describe('notebook schema', () => {
  it('accepts facts and guesses', () =>
    expect(
      notebook.safeParse([
        { n: 1, text: 'A' },
        { n: 2, text: 'B', from: [1] },
      ]).success,
    ).toBe(true))
  it('rejects a line break, which could start a fake prompt section', () => expect(notebook.safeParse([{ n: 1, text: 'A\nCritério: x' }]).success).toBe(false))
  it('rejects more than 40 entries', () => expect(notebook.safeParse(Array.from({ length: 41 }, (_, i) => ({ n: i + 1, text: 'A' }))).success).toBe(false))
  it('rejects a guess with more than three sources', () => expect(notebook.safeParse([{ n: 5, text: 'g', from: [1, 2, 3, 4] }]).success).toBe(false))
})

describe('topic schema', () => {
  it('accepts a school subject', () => expect(topic.safeParse('Fases da Lua').success).toBe(true))
  it('rejects an obscene topic', () => expect(topic.safeParse('Pornografia').success).toBe(false))
})

describe('route', () => {
  const echo = route(z.object({ a: z.number() }), async ({ a }) => ({ a }))

  it('answers valid input', async () => expect(await (await echo(post({ a: 1 }, '10.0.0.2'))).json()).toEqual({ a: 1 }))
  it('rejects invalid input', async () => expect((await echo(post({ a: 'x' }, '10.0.0.3'))).status).toBe(400))

  it('hides what went wrong', async () => {
    const failing = route(z.object({}), async () => {
      throw new Error('criterion: Nas folhas')
    })
    const response = await failing(post({}, '10.0.0.4'))
    expect(response.status).toBe(500)
    expect(await response.text()).not.toContain('folhas')
  })

  it('limits each client to 120 requests a minute', async () => {
    const statuses = []
    for (let i = 0; i < 121; i++) statuses.push((await echo(post({ a: 1 }, '10.0.0.5'))).status)
    expect(statuses.at(-2)).toBe(200)
    expect(statuses.at(-1)).toBe(429)
  })
})
