import { describe, expect, it } from 'vitest'
import { type ClassOverview, digestOf, renderDigest } from './digest'

const NOW = Date.parse('2026-12-12T12:00:00Z')
const student = (name: string, extra: Partial<ClassOverview['students'][number]> = {}) => ({
  name,
  facts: 8,
  pasted: 0,
  doubts: 0,
  last_active: '2026-12-11T12:00:00Z',
  score: 5,
  answered: 6,
  ...extra,
})
const overview: ClassOverview = {
  class: { name: '7º A', subject: 'Ciências' },
  assignments: [{ id: 'a1', topic: 'Fotossíntese' }],
  students: [
    student('Ana'),
    student('Bruno', { score: 1, pasted: 5, doubts: 3 }),
    student('Elisa', { facts: 0, pasted: 0, score: 0, last_active: '2026-12-01T12:00:00Z' }),
  ],
  gaps: [
    { assignment_id: 'a1', question: 'De onde vem a massa da planta?', missed: 2, answered: 3 },
    { assignment_id: 'a1', question: 'O que a folha solta?', missed: 1, answered: 3 },
    { assignment_id: 'a1', question: 'Onde fica a clorofila?', missed: 1, answered: 3 },
    { assignment_id: 'a1', question: 'Por que a folha é verde?', missed: 1, answered: 3 },
    { assignment_id: 'a1', question: 'O que a raiz puxa?', missed: 0, answered: 3 },
  ],
}

describe('digestOf', () => {
  it('keeps the three questions missed most and the students who need a look, most reasons first', () => {
    const digest = digestOf(overview, NOW)
    expect(digest.gaps.map((g) => g.question)).toEqual(['De onde vem a massa da planta?', 'O que a folha solta?', 'Onde fica a clorofila?'])
    expect(digest.needHelp).toEqual([
      { name: 'Bruno', reasons: ['low', 'doubts', 'pasted'] },
      { name: 'Elisa', reasons: ['empty', 'low', 'idle'] },
    ])
    expect(digest.students).toBe(3)
  })
})

describe('renderDigest', () => {
  it('escapes names and questions and links the panel', () => {
    const digest = digestOf({ ...overview, students: [student('<b>Lia</b>', { facts: 0 })] }, NOW)
    const { subject, html, text } = renderDigest(digest, 'https://usepupilo.com/escola')
    expect(subject).toBe('Resumo da turma 7º A')
    expect(html).toContain('&#60;b&#62;Lia&#60;/b&#62;')
    expect(html).not.toContain('<b>Lia')
    expect(html).toContain('href="https://usepupilo.com/escola"')
    expect(text).toContain('- Fotossíntese: De onde vem a massa da planta? (2 de 3 pupilos não acertaram)')
  })

  it('writes English and says when there is nothing to show', () => {
    const empty = digestOf({ ...overview, students: [student('Ana')], gaps: [] }, NOW)
    const { subject, text } = renderDigest(empty, 'https://usepupilo.com/escola', 'en')
    expect(subject).toBe('Class summary: 7º A')
    expect(text).toContain('No exam has been taken in this class yet.')
    expect(text).toContain('Nobody needs a look right now.')
  })
})
