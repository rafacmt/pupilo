import { describe, expect, it } from 'vitest'
import { chooseMove } from './moves'

const lesson = { conflict: null, added: [1], removed: false, kind: 'lesson' as const }

describe('chooseMove', () => {
  it('points out a contradiction first', () => expect(chooseMove(2, { ...lesson, conflict: [1, 2] }, 'curious')).toBe('contradiction'))
  it('says it crossed a fact out', () => expect(chooseMove(1, { ...lesson, added: [], removed: true }, 'curious')).toBe('crossOut'))
  it('answers chat with chat', () => expect(chooseMove(1, { ...lesson, added: [], kind: 'chat' }, 'curious')).toBe('chat'))
  it('says it did not get a lesson that added nothing', () => expect(chooseMove(1, { ...lesson, added: [] }, 'curious')).toBe('unclear'))
  it('alternates repeating and asking when curious', () => {
    expect(chooseMove(1, lesson, 'curious')).toBe('repeat')
    expect(chooseMove(2, lesson, 'curious')).toBe('why')
    expect(chooseMove(4, lesson, 'curious')).toBe('more')
  })
  it('concludes more often when hasty', () => expect(chooseMove(2, lesson, 'hasty')).toBe('conclude'))
  it('concludes every third odd turn when wary', () => {
    expect(chooseMove(3, lesson, 'wary')).toBe('conclude')
    expect(chooseMove(5, lesson, 'wary')).toBe('repeat')
  })
})
