import { expect, it } from 'vitest'
import { ACHIEVEMENTS, award, BARE, badgesOf, dressed, earnedBy, progressOf, stickersFor, tierName, tierOf, wardrobe, wornBy } from './badges'
import type { Fact } from './core/notebook'
import { type ExamQuestion, newPupil, type PupilRecord } from './pupils'

const facts = (n: number, how: Fact['how'] = 'typed'): Fact[] => Array.from({ length: n }, (_, i) => ({ n: i + 1, text: `fato ${i + 1}`, how }))
const pupil = (change: Partial<PupilRecord> = {}): PupilRecord => ({ ...newPupil('1', 'Nina', 'Fases da Lua', 'purple'), ...change })
const asked = (question: string, right: boolean): { from: 'question'; question: ExamQuestion } => ({
  from: 'question',
  question: { index: 0, examiner: 'Ana', question, alternatives: [], marked: [], answer: '', right },
})

it('gives a new pupil no points, no achievement and no accessory', () => {
  expect(progressOf(pupil()).points).toBe(0)
  expect(earnedBy(pupil())).toEqual([])
  expect(badgesOf([pupil()])).toEqual([])
  expect(wornBy(pupil(), [])).toEqual(BARE)
})

it('counts a point per taught fact, not per pasted fact or guess, and stops at 40', () => {
  expect(progressOf(pupil({ notebook: [...facts(3), { n: 4, text: 'g', from: [1] }, { n: 5, text: 'colado', how: 'pasted' }] })).points).toBe(3)
  expect(progressOf(pupil({ notebook: facts(55) })).points).toBe(40)
})

it('adds points for each exam, more for a pass and more again for every answer right', () => {
  expect(progressOf(pupil({ scores: [2] })).points).toBe(10)
  expect(progressOf(pupil({ scores: [5] })).points).toBe(20)
  expect(progressOf(pupil({ scores: [6] })).points).toBe(30)
  expect(progressOf(pupil({ scores: [2, 5, 6] })).points).toBe(60)
})

it('reads the exams of an older record from its result cards', () =>
  expect(progressOf(pupil({ chat: [{ from: 'result', results: [true, true, true, true, true, false], known: [], unknown: [] }] })).points).toBe(20))

it('counts a question once when it was missed and answered right later', () => {
  const chat = [
    asked('a', false),
    asked('a', true),
    asked('b', true),
    { ...asked('c', true), question: { ...asked('c', true).question, ungraded: true as const } },
  ]
  const failed = [{ ...asked('a', false).question, learned: true }]
  expect(progressOf(pupil({ chat, failed })).learned).toBe(1)
})

const ALL = ACHIEVEMENTS.map((a) => a.id)

it('has at least fifteen achievements, each with its own name and its own item', () => {
  expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(15)
  expect(new Set(ALL).size).toBe(ACHIEVEMENTS.length)
  expect(new Set(ACHIEVEMENTS.map((a) => a.reward)).size).toBe(ACHIEVEMENTS.length)
  expect(new Set(ACHIEVEMENTS.map((a) => a.title)).size).toBe(ACHIEVEMENTS.length)
  // Every item can be put on once its badge is the user's, and none without it.
  for (const a of ACHIEVEMENTS) {
    expect(wornBy(pupil({ wearing: a.wear }), [a.id])).not.toEqual(BARE)
    expect(wornBy(pupil({ wearing: a.wear }), [])).toEqual(BARE)
  }
})

it('earns each achievement at its mark', () => {
  expect(earnedBy(pupil({ notebook: facts(4) }))).toEqual([])
  expect(earnedBy(pupil({ notebook: facts(5) }))).toEqual(['facts-1'])
  expect(earnedBy(pupil({ notebook: facts(5, 'spoken') }))).toEqual(['facts-1', 'spoken'])
  expect(earnedBy(pupil({ notebook: facts(20, 'pasted'), scores: [1] }))).toEqual(['exams-1'])
  expect(earnedBy(pupil({ notebook: facts(20) }))).toEqual(['facts-1', 'facts-2'])
  expect(earnedBy(pupil({ notebook: facts(40) }))).toEqual(['facts-1', 'facts-2', 'facts-3'])
  expect(earnedBy(pupil({ scores: [5] }))).toEqual(['exams-1', 'passed-1'])
  expect(earnedBy(pupil({ scores: [5, 5, 5] }))).toEqual(['exams-1', 'passed-1', 'passed-2'])
  expect(earnedBy(pupil({ scores: [0, 0, 0, 0, 0] }))).toEqual(['exams-1', 'exams-2'])
  expect(earnedBy(pupil({ scores: [6, 6, 6, 5, 5, 5] }))).toEqual(['exams-1', 'exams-2', 'passed-1', 'passed-2', 'passed-3'])
  expect(earnedBy(pupil({ scores: Array(15).fill(0) }))).toEqual(['exams-1', 'exams-2', 'exams-3'])
  expect(earnedBy(pupil({ corrected: 3 }))).toEqual(['reviser'])
  expect(earnedBy(pupil({ notebook: [1, 2, 3].map((n) => ({ n, text: 'g', from: [1] })) }))).toEqual(['detective'])
})

it('earns the badges for doubts from questions missed and answered right later', () => {
  const round = (names: string[], right: boolean) => names.map((name) => asked(name, right))
  const solved = (names: string[]) => earnedBy(pupil({ chat: [...round(names, false), ...round(names, true)] }))
  expect(solved(['a'])).toEqual(['doubts-1'])
  expect(solved(['a', 'b', 'c'])).toEqual(['doubts-1', 'doubts-2'])
  expect(solved(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual(['doubts-1', 'doubts-2', 'doubts-3'])
})

it('gives three levels to the same task done more, and none to a badge that stands alone', () => {
  for (const family of ['facts', 'exams', 'passed', 'doubts'] as const)
    expect(([1, 2, 3] as const).map((n) => tierOf(`${family}-${n}`))).toEqual(['bronze', 'silver', 'gold'])
  expect(tierOf('spoken')).toBeUndefined()
})

it('gives the user the badges any pupil reaches, and keeps a badge whatever happens to the pupil', () => {
  const teacher = pupil({ notebook: facts(20), scores: [1] })
  const approved = pupil({ id: '2', scores: [5] })
  expect(badgesOf([teacher, approved])).toEqual(['facts-1', 'facts-2', 'exams-1', 'passed-1'])
  expect(badgesOf([{ ...teacher, notebook: facts(2) }], ['facts-2'])).toEqual(['facts-2', 'exams-1'])
  expect(badgesOf([], ['exams-1', 'facts-2'])).toEqual(['exams-1', 'facts-2'])
})

it('keeps the badges in the order they were earned', () => {
  const first = badgesOf([pupil({ scores: [6] })])
  expect(first).toEqual(['exams-1', 'passed-1'])
  expect(badgesOf([pupil({ notebook: facts(5), scores: [6] })], first)).toEqual(['exams-1', 'passed-1', 'facts-1'])
  expect(badgesOf([], ['passed-1', 'exams-1', 'passed-1'])).toEqual(['passed-1', 'exams-1'])
})

it('ignores stored badges that are not badges', () => {
  expect(badgesOf([], ['champion', 3, 'spoken'])).toEqual(['spoken'])
  expect(badgesOf([], 'spoken')).toEqual([])
  expect(badgesOf([], null)).toEqual([])
})

it('names the badges an exam brings and puts their items on the pupil that earned them', () => {
  const after = pupil({ notebook: facts(20), scores: [6], wearing: { tabs: 'round' } })
  expect(award(after, ['facts-1', 'exams-1'])).toEqual({
    lines: ['Insígnia · Caderno recheado · Óculos de grau', 'Insígnia · Passou de ano · Adesivos na contracapa'],
    wearing: { tabs: 'round', glasses: 'reading', stickers: ['⭐'] },
  })
  expect(award(after, ALL)).toEqual({ lines: [], wearing: { tabs: 'round' } })
})

it('keeps the stickers a pupil already has when a new set is released', () => {
  const chosen = pupil({ wearing: { stickers: ['🚀', '🌈'] } })
  expect(dressed(chosen, ['detective', 'spoken'])).toEqual({ stickers: ['🚀', '🌈'], teeth: true })
  expect(dressed(pupil(), ['detective'])).toEqual({ stickers: ['🐶'] })
})

it('offers the stickers of the sets released, and wears no other', () => {
  expect(stickersFor([])).toEqual([])
  expect(stickersFor(['detective'])).toContain('🐶')
  expect(stickersFor(['detective'])).not.toContain('⭐')
  const mixed = pupil({ wearing: { stickers: ['⭐', '🐶', '🍕'] } })
  expect(wornBy(mixed, ['passed-1', 'detective']).stickers).toEqual(['⭐', '🐶'])
  expect(wornBy(pupil({ wearing: { stickers: ['⭐', '🚀', '🌈', '🍀'] } }), ['passed-1']).stickers).toHaveLength(3)
})

it('wears the items the user put on, on any pupil, once a badge released them', () => {
  const wearing = { glasses: 'juliet', leather: true, stickers: ['🚀'], tabs: 'point', ribbon: true, teeth: true, patch: true, hat: true } as const
  const dressedUp = pupil({ wearing: { ...wearing, stickers: ['🚀'] } })
  expect(wornBy(dressedUp, ALL)).toEqual({ ...wearing, stickers: ['🚀'] })
  expect(wornBy(pupil(), ALL)).toEqual(BARE)
})

it('ignores an item no badge released', () => {
  const dressedUp = pupil({ wearing: { glasses: 'sun', leather: true, stickers: ['🚀'], tabs: 'point', hat: true } })
  expect(wornBy(dressedUp, [])).toEqual(BARE)
  expect(wornBy(dressedUp, ['facts-2'])).toEqual(BARE)
  expect(wornBy(dressedUp, ['doubts-3', 'exams-1', 'passed-2'])).toEqual({ ...BARE, glasses: 'sun', tabs: 'point', hat: true })
})

it('gives no point and no badge for repeating a round, as levels count only its first attempt', () => {
  const result = (right: number) => ({ from: 'result' as const, results: Array.from({ length: 6 }, (_, i) => i < right), known: [], unknown: [] })
  const review = { from: 'system' as const, text: 'Repetição da rodada 1 · as mesmas 6 perguntas' }
  const first = pupil({ scores: [4], examRounds: [1], chat: [asked('a', false), result(4)] })
  const repeated = pupil({
    scores: [4, 6, 6, 6],
    examRounds: [1, 1, 1, 1],
    chat: [asked('a', false), result(4), ...[1, 2, 3].flatMap(() => [review, asked('a', true), result(6)])],
  })
  expect(progressOf(first).points).toBe(10)
  expect(progressOf(repeated).points).toBe(progressOf(first).points)
  expect(earnedBy(repeated)).toEqual(earnedBy(first))
  expect(earnedBy(repeated)).not.toContain('passed-1')
})

it('names the badges an exam brings in English, each with its own English name and item', () => {
  const after = pupil({ notebook: facts(20), scores: [6] })
  expect(award(after, ['facts-1', 'exams-1'], 'en').lines).toEqual([
    'Badge · Packed notebook · Reading glasses',
    'Badge · Moved up a grade · Back cover stickers',
  ])
  expect(new Set(ACHIEVEMENTS.map((a) => a.en.title)).size).toBe(ACHIEVEMENTS.length)
  expect(new Set(ACHIEVEMENTS.map((a) => a.en.reward)).size).toBe(ACHIEVEMENTS.length)
  expect(tierName('silver', 'en')).toBe('Silver')
  expect(tierName('silver')).toBe('Prata')
})

it('counts no badge for a review written in English', () => {
  const chat = [{ from: 'system' as const, text: 'Review of round 1 · the same 6 questions' }, asked('a', false), asked('a', true)]
  expect(progressOf(pupil({ chat })).learned).toBe(0)
})

it('lists every item of a section, the released ones first and the rest locked with the badge that releases them', () => {
  const none = wardrobe([])
  expect(none.tabs.map((c) => [c.value, c.locked])).toEqual([
    ['flag', false],
    ['swallow', true],
    ['point', true],
    ['round', true],
  ])
  expect(none.glasses.every((c) => c.locked && c.badge)).toBe(true)
  const some = wardrobe(['exams-1', 'doubts-2', 'passed-1'])
  expect(some.tabs.every((c) => !c.locked)).toBe(true)
  expect(some.glasses[0]).toMatchObject({ value: 'cat', locked: false })
  expect(some.glasses.slice(1).every((c) => c.locked)).toBe(true)
  expect(some.stickers.filter((c) => !c.locked).map((c) => c.value)).toEqual(stickersFor(['passed-1']))
  expect(some.stickers.at(-1)).toMatchObject({ locked: true, badge: 'facts-3' })
})
