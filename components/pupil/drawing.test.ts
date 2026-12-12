import { describe, expect, it } from 'vitest'
import { LIVE, TABS } from '../stationery/figures'
import { BARE, faceMarkup, pupilMarkup, STILL, tabsMarkup, thoughtMarkup } from './drawing'
import { EXPRESSIONS, type Expression, NEUTRAL } from './reactions'

const faceOf = (expression: Expression) => ({ ...NEUTRAL, ...EXPRESSIONS[expression] })
const sections = { facts: 0, guesses: 0, doubts: 0, exam: null }

describe('faceMarkup', () => {
  it('draws every expression without a number that is not one', () => {
    for (const expression of Object.keys(EXPRESSIONS) as Expression[]) expect(faceMarkup(faceOf(expression))).not.toMatch(/NaN|undefined|Infinity/)
  })
  it('gives smitten and starry eyes in colour, and plain eyes none', () => {
    expect(faceMarkup(faceOf('smitten'))).toContain('var(--pupil-red)')
    expect(faceMarkup(faceOf('starry'))).toContain('var(--pupil-yellow)')
    expect(faceMarkup(faceOf('attentive'))).not.toContain('var(--pupil-red)')
  })
  it('shuts only the poked eye', () => {
    const face = faceOf('annoyed')
    const open = faceMarkup(face)
    const left = faceMarkup(face, 0, BARE, { ...STILL, wink: { side: -1, shut: 1 } })
    const right = faceMarkup(face, 0, BARE, { ...STILL, wink: { side: 1, shut: 1 } })
    expect(left).not.toBe(open)
    expect(right).not.toBe(open)
    expect(left).not.toBe(right)
    expect(faceMarkup(face, 0, BARE, { ...STILL, wink: { side: -1, shut: 0 } })).toBe(open)
  })
  it('flushes the cover red only when angry', () => {
    expect(faceMarkup(faceOf('angry'))).toContain('color-mix(in oklch, var(--pupil-red) 82%')
    expect(faceMarkup(faceOf('annoyed'))).not.toContain('var(--pupil-red)')
  })
  it('shows the tongue only when concentrating, and a laugh moves with time', () => {
    expect(faceMarkup(faceOf('concentrating'))).toContain('var(--pupil-red) 62%')
    expect(faceMarkup(faceOf('veryHappy'))).not.toContain('var(--pupil-red) 62%')
    const laugh = (t: number) => faceMarkup(faceOf('laughing'), 0, BARE, { ...STILL, t })
    expect(laugh(0)).not.toBe(laugh(0.1))
  })
  it('sheds a tear only when very sad', () => {
    expect(faceMarkup(faceOf('verySad'))).toContain('var(--section-facts)')
    expect(faceMarkup(faceOf('sad'))).not.toContain('var(--section-facts)')
  })
  it('moves the eyes to look', () => {
    expect(faceMarkup(faceOf('attentive'), 0, BARE, { ...STILL, look: { x: 1, y: 0 } })).not.toBe(faceMarkup(faceOf('attentive')))
  })
  it('opens the mouth while talking', () => {
    expect(faceMarkup(faceOf('attentive'), 0, BARE, { ...STILL, talk: 1 })).not.toBe(faceMarkup(faceOf('attentive')))
  })
  it('hides the right eye under the patch and only there', () => {
    const eyes = (markup: string) => markup.match(/<ellipse cx="[\d.]+" cy="[\d.]+" rx="[\d.]+" ry="[\d.]+" style="fill:var\(--stationery-deep\)"/g)?.length
    expect(eyes(faceMarkup(faceOf('attentive')))).toBe(2)
    expect(eyes(faceMarkup(faceOf('attentive'), 0, { ...BARE, patch: true }))).toBe(1)
  })
})

describe('pupilMarkup', () => {
  it('holds the calculator only while calculating', () => {
    expect(pupilMarkup(sections, [], faceOf('calculating'))).toContain('var(--section-facts)')
    expect(pupilMarkup(sections, [], faceOf('thinking'))).not.toContain('var(--section-facts)')
  })
  it('floats a note while whistling and Z’s while asleep', () => {
    expect(pupilMarkup(sections, [], faceOf('whistling'))).toContain('var(--section-exam)')
    expect(pupilMarkup(sections, [], faceOf('sleepy'))).toContain('var(--section-guesses)')
  })
  it('puts the hat on a blank notebook too', () => {
    expect(pupilMarkup(sections, [], null, 0, { ...BARE, hat: true })).toContain('var(--pupil-red)')
  })
})

describe('thoughtMarkup', () => {
  it('draws nothing without a thought, and each icon in its colour', () => {
    expect(thoughtMarkup(null)).toBe('')
    expect(thoughtMarkup('scribble')).toContain('var(--danger)')
    expect(thoughtMarkup('link')).toContain('var(--section-guesses)')
  })
  it('turns the signs of a sum with time', () => {
    expect(thoughtMarkup('sum', 0)).toContain('>+<')
    expect(thoughtMarkup('sum', 0.7)).toContain('>−<')
  })
})

describe('tabsMarkup', () => {
  it('draws a tab of a defined length for every count, longer as the count grows', () => {
    const lengths = Array.from({ length: 42 }, (_, facts) => tabsMarkup({ ...sections, facts }))
    expect(lengths[0]).toBe('')
    for (const markup of lengths.slice(1)) expect(markup).not.toMatch(/undefined|^$/)
    expect(lengths[1]).not.toBe(lengths[40])
    expect(lengths[40]).toBe(lengths[41])
    expect(tabsMarkup({ ...sections, exam: 0 })).not.toBe('')
  })
  it("gives the shelf book and the front avatar the live pupil's tabs, at the same lengths", () => {
    const picked = (markup: string, steps: readonly (readonly string[])[]) => steps.map((lengths) => lengths.findIndex((tab) => markup.includes(tab)))
    for (const counts of [sections, { ...sections, facts: 3 }, { facts: 40, guesses: 2, doubts: 0, exam: 0 }, { facts: 12, guesses: 10, doubts: 6, exam: 4 }]) {
      const live = picked(tabsMarkup(counts), LIVE.tabs)
      expect(picked(tabsMarkup(counts, TABS.shelf), TABS.shelf)).toEqual(live)
      expect(picked(tabsMarkup(counts, TABS.front), TABS.front)).toEqual(live)
    }
    expect(picked(tabsMarkup({ facts: 1, guesses: 0, doubts: 0, exam: null }, TABS.front), TABS.front)).toEqual([0, -1, -1, -1])
  })
})
