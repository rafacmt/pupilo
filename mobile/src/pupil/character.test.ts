import { describe, expect, it } from 'vitest'
import { timeline } from './character'

describe('the character', () => {
  it('plays each event after the hold of the one before, then rests', () => {
    const { beats } = timeline(['fact.added', 'question.asked'], 0)
    expect(beats).toEqual([
      { at: 0, expression: 'understood', hop: true },
      { at: 1600, expression: 'curious', hop: false },
      { at: 5600, expression: 'attentive', hop: false },
    ])
  })

  it('frowns harder at a second failure in a row', () => {
    const first = timeline(['request.failed'], 0)
    expect(first.failures).toBe(1)
    expect(timeline(['request.failed'], first.failures).beats[0].expression).toBe('frustrated')
  })

  it('keeps a face with no hold until the next event', () => {
    expect(timeline(['turn.waiting'], 0).beats).toEqual([{ at: 0, expression: 'thinking', hop: false }])
  })
})
