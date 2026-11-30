import { describe, expect, it } from 'vitest'
import { linesFor } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import { isQuestion, onlyTaughtWords } from '../../lib/core/vocabulary'
import { pupilLines, TOUR } from './script'

describe.each(['pt', 'en'] as const)('the demo in %s', (locale) => {
  const text = TOUR[locale]
  const facts: Fact[] = text.facts.map((fact, i) => ({ n: i + 1, text: fact }))
  const firstTwo = facts.slice(0, 2)

  it('has one caption and one name per scene', () => {
    expect(text.captions).toHaveLength(5)
    expect(text.steps).toHaveLength(5)
  })

  it('teaches the facts it notes', () => {
    for (const fact of firstTwo) expect(onlyTaughtWords(fact.text, [{ n: 1, text: text.you }], '', false, locale)).toBe(true)
    expect(text.doubt.explain).toBe(facts[2].text)
  })

  it('has the pupil say only fixed lines or taught words', () => {
    const lines = pupilLines(locale)
    expect(linesFor(locale).NOTED).toEqual(expect.arrayContaining([lines.noted, lines.again]))
    expect(isQuestion({ text: text.question, fact: null })).toBe(true)
    expect(onlyTaughtWords(text.question, firstTwo, text.you, true, locale)).toBe(true)
    const guess = text.guess.match(
      locale === 'pt' ? /^Tenho um palpite: (.+) \(por causa do 1 e do 2\)\. Tô certo\?$/ : /^I have a guess: (.+) \(because of 1 and 2\)\. Am I right\?$/,
    )
    expect(guess).not.toBeNull()
    expect(onlyTaughtWords(guess?.[1] ?? '', firstTwo, '', false, locale)).toBe(true)
    expect(onlyTaughtWords(text.guessRow, firstTwo, '', false, locale)).toBe(true)
    expect(onlyTaughtWords(text.exam.answer, firstTwo, '', false, locale)).toBe(true)
    expect(onlyTaughtWords(text.doubt.question, firstTwo, '', false, locale)).toBe(false)
  })
})
