import { describe, expect, it } from 'vitest'
import { summarise } from '../components/insights/summary'
import { examAnswer } from '../components/room/useExam'
import { progressOf, sealsOf } from './achievements'
import { award, badgesOf, personalPoints } from './badges'
import { candidatesFor } from './core/exam'
import { linesFor } from './core/lines'
import type { Locale } from './core/locale'
import { type Fact, taught } from './core/notebook'
import { preparedAnswerKey } from './core/prepared'
import { isQuestion, onlyTaughtWords } from './core/vocabulary'
import { EXAMPLES, isExample, personalPupils } from './examples'
import { notedLine } from './firstRun'
import { titleFor } from './levels'
import { type Message, newPupil } from './pupils'
import { exportPupil, importPupil } from './transfer'

const FALLBACK: Record<Locale, string[]> = { pt: ['Por que isso acontece?', 'Como isso funciona?'], en: ['Why does that happen?', 'How does that work?'] }
const GUESS: Record<Locale, RegExp> = {
  pt: /^Tenho um palpite: (.+) \(por causa ((?:do \d+(?:, | e )?)+)\)\. Tô certo\?$/,
  en: /^I have a guess: (.+) \(because of ((?:\d+(?:, | and )?)+)\)\. Am I right\?$/,
}

/** Whether a pupil line could come out of the lesson code: a fixed line, a guess from its premises, or taught words only. */
function allowed(text: string, facts: Fact[], message: string, locale: Locale): boolean {
  const t = linesFor(locale)
  const fixed = [...t.NOTED, t.KEPT_GUESS, ...Object.values(t.CHAT).flat(), ...t.INSIST, ...FALLBACK[locale]]
  if (fixed.includes(text) || facts.some((_, i) => text === notedLine(i + 1, locale))) return true
  const guess = text.match(GUESS[locale])
  if (guess) {
    const from = [...guess[2].matchAll(/\d+/g)].map(Number)
    return onlyTaughtWords(
      guess[1],
      facts.filter((f) => from.includes(f.n)),
      '',
      false,
      locale,
    )
  }
  const opener = [...t.OPENERS.whatIf, ...t.OPENERS.connect].find((o) => text.startsWith(`${o} `))
  const said = opener ? text.slice(opener.length + 1) : text
  return onlyTaughtWords(said, facts, message, isQuestion({ text: said, fact: null }), locale)
}

describe.each((['pt', 'en'] as const).flatMap((locale) => EXAMPLES[locale].map((pupil) => ({ locale, pupil, name: pupil.name }))))(
  'the example $name',
  ({ locale, pupil }) => {
    it('is a valid pupil file with no sealed exam and no criterion', () => {
      expect(isExample(pupil)).toBe(true)
      expect(pupil.sealed).toBeNull()
      expect(pupil.previous).toBeUndefined()
      expect(importPupil(exportPupil(pupil), 'x')).toEqual({ ...pupil, id: 'exemplo-x' })
      const text = JSON.stringify(pupil)
      for (const q of preparedAnswerKey(EXAMPLES.pt.find((p) => p.id === pupil.id)?.topic ?? '')?.questions ?? []) expect(text).not.toContain(q.criterion)
    })

    it('says in the lesson only what it was taught, and opens a noted turn with a receipt', () => {
      const t = linesFor(locale)
      let message = ''
      let facts: Fact[] = []
      let noted = false
      for (const m of pupil.chat) {
        if (m.from === 'me') message = m.text
        if (m.from === 'noted') {
          const ns = [...m.text.matchAll(/\d+/g)].map(Number)
          facts = pupil.notebook.filter((f) => f.n <= Math.max(...ns, ...facts.map((f) => f.n)))
          noted = true
        }
        if (m.from !== 'pupil') continue
        expect(allowed(m.text, taught(facts), message, locale), m.text).toBe(true)
        if (noted) expect([...t.NOTED, t.KEPT_GUESS, notedLine(facts.length, locale)].includes(m.text) || GUESS[locale].test(m.text), m.text).toBe(true)
        noted = false
      }
    })

    it('keeps guesses that rest on taught facts', () => {
      for (const g of pupil.notebook.filter((f) => f.from))
        expect(
          onlyTaughtWords(
            g.text,
            taught(pupil.notebook).filter((f) => g.from?.includes(f.n)),
            '',
            false,
            locale,
          ),
          g.text,
        ).toBe(true)
    })

    it('answers its exam from its notebook alone, with the options the exam would show', () => {
      const asked = pupil.chat.flatMap((m: Message) => (m.from === 'question' ? [m.question] : []))
      if (!asked.length) return
      if (locale === 'pt') expect(asked.map((q) => q.question)).toEqual(preparedAnswerKey(pupil.topic)?.questions.map((q) => q.question))
      for (const q of asked) {
        expect(q.alternatives.map((a) => a.fact)).toEqual(candidatesFor(q.question, taught(pupil.notebook), q.marked, locale))
        if (!q.marked.length) expect(q.answer).toBe(examAnswer(linesFor(locale).DONT_KNOW, locale))
        else
          expect(
            onlyTaughtWords(
              q.answer,
              taught(pupil.notebook).filter((f) => q.marked.includes(f.n)),
              '',
              false,
              locale,
            ),
            q.answer,
          ).toBe(true)
      }
      expect(pupil.doubts).toEqual(asked.filter((q) => !q.right).map((q) => q.question))
    })
  },
)

it('has the same pupils in English, line for line', () => {
  const shape = (p: (typeof EXAMPLES.pt)[number]) => ({
    id: p.id,
    color: p.color,
    kinds: p.chat.map((m) => m.from),
    notebook: p.notebook.map((f) => [f.n, f.from, f.how]),
    attempts: p.attempts,
    round: p.round,
  })
  expect(EXAMPLES.en.map(shape)).toEqual(EXAMPLES.pt.map(shape))
})

it.each(['pt', 'en'] as const)('counts only personal teaching in %s', (locale) => {
  const examples = EXAMPLES[locale]
  const own = { ...newPupil('mine', 'Lume', 'Luz', 'blue'), notebook: [{ n: 1, text: 'Uma luz.', how: 'typed' as const }], days: ['2026-11-30'] }
  for (const count of [0, 1]) {
    const records = count ? [...examples, own] : examples
    const summary = summarise(personalPupils(records))
    expect(summary.totals).toEqual({ topics: count, facts: count, exams: 0, doubts: 0 })
    expect(summary.days.taught).toBe(count)
    expect(summary.teaching.how).toEqual({ spoken: 0, typed: count, pasted: 0 })
    expect(personalPoints(records)).toBe(count)
    expect(badgesOf(records)).toEqual([])
    expect(titleFor(records, locale).title.name).toBe(locale === 'pt' ? 'Monitor' : 'Tutor')
    expect(
      progressOf(records)
        .filter((a) => a.tier)
        .map((a) => a.id),
    ).toEqual(count ? ['first-fact'] : [])
  }
  expect(sealsOf(examples[0]).length).toBeGreaterThan(0)
  expect(award(examples[0], []).lines).toEqual([])
})
