import { describe, expect, it } from 'vitest'
import { type Act, nextAct } from './acts'

describe('nextAct', () => {
  it('never gives two pupils the same act, and stops when every act is taken', () => {
    const ids = ['a', 'b', 'c', 'd', 'e']
    for (let run = 0; run < 50; run++) {
      const current: Record<string, Act> = {}
      for (let next = nextAct(current, ids); next; next = nextAct(current, ids)) current[next.id] = next.act
      expect(new Set(Object.values(current)).size).toBe(Object.keys(current).length)
      expect(Object.keys(current)).toHaveLength(3)
    }
  })

  it('gives nothing when every pupil is busy', () => {
    expect(nextAct({ a: 'sleep' }, ['a'])).toBeNull()
  })
})
