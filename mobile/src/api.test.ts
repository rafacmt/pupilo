import { describe, expect, it, vi } from 'vitest'

vi.mock('expo/fetch', () => ({ fetch: vi.fn() }))
const { lineReader } = await import('./api')

describe('lineReader', () => {
  it('hands over whole lines only, across chunks', () => {
    const lines: unknown[] = []
    const push = lineReader((l) => lines.push(l))
    push('{"step":{"kind":"chec')
    expect(lines).toEqual([])
    push('ked"}}\n{"done":')
    expect(lines).toEqual([{ step: { kind: 'checked' } }])
    push('{"a":1}}\n\n')
    expect(lines).toEqual([{ step: { kind: 'checked' } }, { done: { a: 1 } }])
  })
})
