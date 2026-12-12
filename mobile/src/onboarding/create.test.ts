import { describe, expect, it } from 'vitest'
import { pupilFrom, teamWrites, topicProblem } from './create'

describe('creating a pupil', () => {
  it('knows the topics with a hand-written exam, whatever the case or final mark', () => {
    expect(teamWrites('fases da lua?')).toBe(true)
    expect(teamWrites('Fases da Terra')).toBe(false)
  })

  it('refuses an empty topic', () => {
    expect(topicProblem('  ')).toBe('empty')
    expect(topicProblem('Fotossíntese')).toBeNull()
  })

  it('makes a blank pupil with what the user said they know', () => {
    const pupil = pupilFrom({ name: ' Lia ', topic: 'Fotossíntese ', color: 'blue', known: 'some' }, 'id1')
    expect(pupil).toMatchObject({ id: 'id1', name: 'Lia', topic: 'Fotossíntese', color: 'blue', known: 'some', notebook: [], chat: [] })
    expect(pupilFrom({ name: 'Lia', topic: 'x', color: 'blue', known: null }, 'id2').known).toBeUndefined()
  })
})
