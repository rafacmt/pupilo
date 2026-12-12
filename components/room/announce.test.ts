import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../../lib/examples'
import type { ExamQuestion } from '../../lib/pupils'
import { examAnnouncement } from './announce'
import type { LogItem } from './examLog'
import type { LiveQuestion } from './useExam'

const asked = EXAMPLES.pt.flatMap((p) => p.failed ?? [])[0]
if (!asked) throw new Error('an example pupil needs a failed question')
const right: ExamQuestion = { ...asked, right: true }
const wrong: ExamQuestion = { ...asked, right: false }
const exam = (questions: ExamQuestion[]): LogItem => ({ kind: 'exam', questions, at: 1 })
const live: LiveQuestion = { step: 2, examiner: asked.examiner, question: asked.question, trail: [] }

describe('the lesson announcer during an exam', () => {
  it('says nothing outside an exam or before the first question arrives', () => {
    expect(examAnnouncement(undefined, null, 'pt')).toBe('')
    expect(examAnnouncement({ kind: 'message', message: { from: 'pupil', text: 'Oi' }, at: 0 }, null, 'pt')).toBe('')
    expect(examAnnouncement(exam([]), null, 'pt')).toBe('')
    expect(examAnnouncement(exam([]), { ...live, question: '' }, 'pt')).toBe('')
  })

  it('says the question number, then each step of the trail', () => {
    expect(examAnnouncement(exam([right]), live, 'pt')).toBe('Pergunta 2 de 6. Procurando no caderno')
    expect(examAnnouncement(exam([right]), live, 'en')).toBe('Question 2 of 6. Looking in the notebook')
    expect(examAnnouncement(exam([right]), { ...live, trail: ['Leu a pergunta', 'Achou o fato 2'] }, 'pt')).toBe('Achou o fato 2')
  })

  it('waits for the saved question before the verdict, and says right and wrong the same way', () => {
    const scanning = { ...live, trail: ['Achou o fato 2'], graded: right, scanning: 0 }
    expect(examAnnouncement(exam([]), scanning, 'pt')).toBe('Achou o fato 2')
    expect(examAnnouncement(exam([right]), null, 'pt')).toBe('Certo')
    expect(examAnnouncement(exam([wrong]), null, 'pt')).toBe('Errado')
    expect(examAnnouncement(exam([right]), null, 'en')).toBe('Right')
    expect(examAnnouncement(exam([wrong]), null, 'en')).toBe('Wrong')
  })

  it('gives the score at the end', () => {
    const ended: LogItem = {
      kind: 'exam',
      questions: [right, wrong],
      at: 1,
      result: { from: 'result', results: [true, false], known: [], rejected: [], unknown: [], said: 'Terminei.' },
    }
    expect(examAnnouncement(ended, null, 'pt')).toBe('Resultado: 1 de 2')
    expect(examAnnouncement(ended, null, 'en')).toBe('Result: 1 of 2')
  })

  it('never reads the question, an option or an answer', () => {
    const said = [examAnnouncement(exam([right]), live, 'pt'), examAnnouncement(exam([right]), null, 'pt'), examAnnouncement(exam([wrong]), null, 'pt')].join(
      ' ',
    )
    for (const text of [asked.question, asked.answer, ...asked.alternatives.map((a) => a.text)]) expect(said).not.toContain(text)
  })
})
