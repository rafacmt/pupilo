import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../../lib/examples'
import { DoubtCard } from './DoubtCard'
import { ExamCard, type ExamPage } from './ExamCard'
import { QuestionCard } from './QuestionCard'
import { StepTrail } from './StepTrail'

// These cards render inside the lesson's log, so none may declare a live region of its own
// (WCAG 4.1.3, docs/design-system/announcements.md rules 1 and 2).
const LIVE = /aria-live|role="(status|alert|log)"/

const pupil = EXAMPLES.pt.find((p) => p.failed?.length) ?? EXAMPLES.pt[0]
const asked = pupil.failed?.[0]
if (!asked) throw new Error('an example pupil needs a failed question')
const graded: ExamPage = {
  examiner: asked.examiner,
  tone: 1,
  question: asked.question,
  alternatives: asked.alternatives,
  marked: asked.marked,
  answer: asked.answer,
  verdict: 'wrong',
}
const working: ExamPage = { ...graded, marked: undefined, answer: undefined, verdict: undefined, working: ['Lendo a pergunta'] }
const noop = () => {}

const cards = {
  'ExamCard while working': createElement(ExamCard, { pupilName: pupil.name, total: 6, pages: [working], docked: true, onExplain: noop }),
  'ExamCard graded': createElement(ExamCard, { pupilName: pupil.name, total: 6, pages: [graded], onExplain: noop }),
  'ExamCard with its result': createElement(ExamCard, {
    pupilName: pupil.name,
    total: 6,
    pages: [graded],
    result: { results: [false], said: 'Fiz o que pude.' },
    doubts: [asked.question],
    onExplain: noop,
  }),
  'QuestionCard graded': createElement(QuestionCard, {
    step: 1,
    total: 6,
    examiner: asked.examiner,
    tone: 1,
    question: asked.question,
    alternatives: asked.alternatives,
    answer: asked.answer,
    verdict: 'right',
  }),
  'DoubtCard open': createElement(DoubtCard, {
    step: 1,
    total: 1,
    examiner: asked.examiner,
    tone: 1,
    question: asked.question,
    actions: [{ label: 'Explicar', onSelect: noop }],
    onToggle: noop,
    onClose: noop,
  }),
  'DoubtCard noted': createElement(DoubtCard, {
    step: 1,
    total: 1,
    examiner: asked.examiner,
    tone: 1,
    question: asked.question,
    actions: [],
    noted: 3,
    onRetry: noop,
    onToggle: noop,
    onClose: noop,
  }),
  StepTrail: createElement(StepTrail, {
    steps: [
      { label: 'Lendo a pergunta', state: 'done' },
      { label: 'Procurando no caderno', state: 'active' },
    ],
  }),
}

describe('exam cards declare no live region', () => {
  it.each(Object.entries(cards))('%s', (_, card) => {
    expect(renderToStaticMarkup(card)).not.toMatch(LIVE)
  })
})
