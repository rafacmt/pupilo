import { describe, expect, it, vi } from 'vitest'
import { sharedAllows } from './limit'

const ENV = { NEXT_PUBLIC_SUPABASE_URL: 'https://db.test', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'pk', ESCOLA_RECEIPT_SECRET: 'ab' }
const answering = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

describe('sharedAllows', () => {
  it('allows when the database takes a hit', async () => expect(await sharedAllows('1.2.3.4', 30, ENV, answering(200, true))).toBe(true))
  it('refuses when the allowance is spent', async () => expect(await sharedAllows('1.2.3.4', 30, ENV, answering(200, false))).toBe(false))
  it('fails closed when the database refuses', async () => expect(await sharedAllows('1.2.3.4', 30, ENV, answering(500, { message: 'x' }))).toBe(false))
  it('fails closed when the database cannot be reached', async () => {
    const down = vi.fn(async () => {
      throw new TypeError('fetch failed')
    }) as unknown as typeof fetch
    expect(await sharedAllows('1.2.3.4', 30, ENV, down)).toBe(false)
  })
  it('sends a hash of the address, never the address', async () => {
    const fetcher = answering(200, true)
    await sharedAllows('1.2.3.4', 30, ENV, fetcher)
    const body = String((fetcher as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1].body)
    expect(body).not.toContain('1.2.3.4')
    expect(JSON.parse(body).p_key).toMatch(/^[0-9a-f]{64}$/)
  })
  it('allows without the variables, on a local run', async () => expect(await sharedAllows('1.2.3.4', 30, {}, answering(500, null))).toBe(true))
})
