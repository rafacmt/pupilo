import { describe, expect, it } from 'vitest'
import { chooseMove } from './moves'

const lesson = { conflict: null, added: [1], removed: false, kind: 'lesson' as const }

describe('chooseMove', () => {
  it('points out a contradiction first', () => expect(chooseMove(2, { ...lesson, conflict: [1, 2] }, 'curious')).toBe('contradiction'))
  it('says it crossed a fact out', () => expect(chooseMove(1, { ...lesson, added: [], removed: true }, 'curious')).toBe('crossOut'))
  it('answers chat with chat', () => expect(chooseMove(1, { ...lesson, added: [], kind: 'chat' }, 'curious')).toBe('chat'))
  it('says it did not get a lesson that added nothing', () => expect(chooseMove(1, { ...lesson, added: [] }, 'curious')).toBe('unclear'))
  it('insists once when the answer to its question added nothing', () => expect(chooseMove(1, { ...lesson, added: [] }, 'curious', true)).toBe('insist'))
  it('asks follow-up questions most of the time', () => {
    const moves = Array.from({ length: 12 }, (_, i) => chooseMove(i + 1, lesson, 'curious'))
    expect(moves.filter((m) => m === 'why' || m === 'how').length).toBeGreaterThanOrEqual(6)
    expect(moves).toContain('whatIf')
    expect(moves).toContain('connect')
  })
  it('guesses more often when hasty', () => {
    const guesses = (t: 'hasty' | 'curious') => Array.from({ length: 12 }, (_, i) => chooseMove(i + 1, lesson, t)).filter((m) => m === 'conclude').length
    expect(guesses('hasty')).toBeGreaterThan(guesses('curious'))
  })
})
