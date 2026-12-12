import { describe, expect, it } from 'vitest'
import { ACTS, type Act, nextAct, nextDoubter } from './acts'

describe('nextAct', () => {
  it('never gives two pupils the same act, and stops when every act is taken', () => {
    const ids = ['a', 'b', 'c', 'd', 'e']
    for (let run = 0; run < 50; run++) {
      const current: Record<string, Act> = {}
      for (let next = nextAct(current, ids); next; next = nextAct(current, ids)) current[next.id] = next.act
      expect(new Set(Object.values(current)).size).toBe(Object.keys(current).length)
      expect(Object.keys(current)).toHaveLength(ACTS.length)
    }
  })

  it('gives nothing when every pupil is busy', () => {
    expect(nextAct({ a: 'sleep' }, ['a'])).toBeNull()
  })
})

describe('nextDoubter', () => {
  it('takes turns in shelf order, one pupil at a time', () => {
    expect(nextDoubter({}, ['a', 'b', 'c'])).toBe('a')
    expect(nextDoubter({}, ['a', 'b', 'c'], 'a')).toBe('b')
    expect(nextDoubter({}, ['a', 'b', 'c'], 'c')).toBe('a')
    expect(nextDoubter({ b: 'doubt' }, ['a', 'b', 'c'], 'a')).toBeNull()
  })

  it('skips a pupil busy with another act', () => {
    expect(nextDoubter({ b: 'sleep' }, ['a', 'b', 'c'], 'a')).toBe('c')
    expect(nextDoubter({ a: 'whistle' }, ['a'])).toBeNull()
  })
})
