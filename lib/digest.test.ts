import { describe, expect, it } from 'vitest'
import { type ClassOverview, digestOf, renderDigest } from './digest'

const NOW = Date.parse('2026-12-12T12:00:00Z')
const student = (extra: Partial<ClassOverview['students'][number]> = {}) => ({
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
  students: [student(), student({ score: 1, pasted: 5, doubts: 3 }), student({ facts: 0, pasted: 0, score: 0, last_active: '2026-12-01T12:00:00Z' })],
  gaps: [
    { assignment_id: 'a1', question: 'O que a folha solta?', missed: 1, answered: 3 },
    { assignment_id: 'a1', question: 'De onde vem a massa da planta?', missed: 2, answered: 3 },
    { assignment_id: 'a1', question: 'Onde fica a clorofila?', missed: 1, answered: 3 },
    { assignment_id: 'a1', question: 'Por que a folha é verde?', missed: 1, answered: 3 },
    { assignment_id: 'a1', question: 'O que a raiz puxa?', missed: 0, answered: 3 },
  ],
}

describe('digestOf', () => {
  it('keeps the three questions missed most and counts students by reason', () => {
    const digest = digestOf(overview, NOW)
    expect(digest.gaps.map((g) => g.question)).toEqual(['De onde vem a massa da planta?', 'O que a folha solta?', 'Onde fica a clorofila?'])
    expect(digest.flags).toEqual({ low: 2, doubts: 1, pasted: 1, idle: 1, empty: 1 })
    expect(digest.students).toBe(3)
    expect(digest.examined).toBe(3)
  })
})

describe('renderDigest', () => {
  it('gives counts, never a name, escapes the questions and links the panel', () => {
    const students = overview.students.map((s, i) => ({ ...s, name: ['Ana', 'Bruno', 'Elisa'][i] }))
    const digest = digestOf({ ...overview, students, gaps: [{ assignment_id: 'a1', question: '<b>Por quê?</b>', missed: 1, answered: 3 }] }, NOW)
    const { subject, html, text } = renderDigest(digest, 'https://escola.usepupilo.com')
    expect(subject).toBe('Resumo da turma 7º A')
    expect(html).toContain('&#60;b&#62;Por quê?&#60;/b&#62;')
    expect(html).not.toContain('<b>Por')
    expect(text).toContain('- 2 alunos (o pupilo errou mais da metade das respostas nas rodadas mais recentes das tarefas)')
    expect(text).not.toMatch(/Ana|Bruno|Elisa/)
    expect(html).not.toMatch(/Ana|Bruno|Elisa/)
    expect(subject).not.toMatch(/Ana|Bruno|Elisa/)
    expect(html).toContain('href="https://escola.usepupilo.com"')
    expect(text).toContain('- Fotossíntese: <b>Por quê?</b> (1 de 3 pupilos não acertaram)')
  })

  it('writes English and tells no exam apart from no missed question', () => {
    const passed = digestOf({ ...overview, students: [student()], gaps: [] }, NOW)
    const { subject, text } = renderDigest(passed, 'https://escola.usepupilo.com', 'en')
    expect(subject).toBe('Class summary: 7º A')
    expect(text).toContain('The pupils got every question of their latest exams right.')
    expect(text).toContain('Nobody needs a look right now.')
    const unexamined = digestOf({ ...overview, students: [student({ answered: 0, score: 0 })], gaps: [] }, NOW)
    expect(renderDigest(unexamined, 'https://escola.usepupilo.com', 'en').text).toContain('No exam has been taken in this class yet.')
  })

  it.each([
    ['pt', 'A turma errou perguntas, mas o texto delas não está disponível.'],
    ['en', 'The class missed questions, but their text is not available.'],
  ] as const)('reports misses without question text in %s', (locale, message) => {
    const digest = digestOf(
      {
        ...overview,
        students: [student({ score: 0, answered: 1 })],
        gaps: [{ assignment_id: 'a1', question: null, missed: 1, answered: 1 }],
      },
      NOW,
    )
    const { html, text } = renderDigest(digest, 'https://escola.usepupilo.com', locale)
    expect(digest.gaps).toEqual([])
    expect(html).toContain(message)
    expect(text).toContain(message)
  })
})
