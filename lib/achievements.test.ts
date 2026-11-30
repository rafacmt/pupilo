import { describe, expect, it } from 'vitest'
import { type AchievementId, newlyEarned, progressOf, sealsOf, titleOf } from './achievements'
import { type ExamQuestion, newPupil, type PupilRecord } from './pupils'

const pupil = (change: Partial<PupilRecord> = {}, topic = 'Juros compostos'): PupilRecord => ({ ...newPupil('p', 'Nina', topic, 'blue'), ...change })
const facts = (n: number, how: 'typed' | 'spoken' = 'typed') => Array.from({ length: n }, (_, i) => ({ n: i + 1, text: `Fato ${i + 1}.`, how }))
const asked = (question: string, right: boolean): { from: 'question'; question: ExamQuestion } => ({
  from: 'question',
  question: { index: 0, examiner: 'Seu Porquê', question, alternatives: [], marked: [], answer: '', right },
})
const round = (right: number) => ({ from: 'result' as const, results: Array.from({ length: 6 }, (_, i) => i < right), known: [], unknown: [] })
const tier = (pupils: PupilRecord[], id: AchievementId) => progressOf(pupils).find((p) => p.id === id)?.tier

describe('achievements', () => {
  it('earns nothing with no pupils, or with a new pupil', () => {
    expect(progressOf([]).every((p) => p.tier === 0)).toBe(true)
    expect(progressOf([pupil()]).every((p) => p.tier === 0)).toBe(true)
  })

  it('first-fact at the first taught fact', () => {
    expect(tier([pupil({ notebook: facts(1) })], 'first-fact')).toBe(1)
  })

  it('facts counts one notebook, not the sum of several, at 10, 25 and 40', () => {
    expect(tier([pupil({ notebook: facts(9) }), pupil({ notebook: facts(9) })], 'facts')).toBe(0)
    expect(tier([pupil({ notebook: facts(10) })], 'facts')).toBe(1)
    expect(tier([pupil({ notebook: facts(24) })], 'facts')).toBe(1)
    expect(tier([pupil({ notebook: facts(25) })], 'facts')).toBe(2)
    expect(tier([pupil({ notebook: facts(40) })], 'facts')).toBe(3)
  })

  it('why-answered counts the pupil’s "por quê" and "como" answered with a new fact, at 1, 10 and 30', () => {
    const answered = (n: number) =>
      pupil({
        chat: Array.from({ length: n }, () => [
          { from: 'pupil' as const, text: 'Por que isso acontece?' },
          { from: 'me' as const, text: 'Porque sim.' },
          { from: 'noted' as const, text: 'Anotado' },
        ]).flat(),
      })
    expect(tier([pupil({ chat: [{ from: 'pupil', text: 'Por que isso acontece?' }] })], 'why-answered')).toBe(0)
    expect(tier([answered(1)], 'why-answered')).toBe(1)
    expect(tier([answered(9)], 'why-answered')).toBe(1)
    expect(tier([answered(10)], 'why-answered')).toBe(2)
    expect(tier([answered(30)], 'why-answered')).toBe(3)
  })

  it('own-words at 1, 3 and 10', () => {
    expect(tier([pupil({ ownWords: 1 })], 'own-words')).toBe(1)
    expect(tier([pupil({ ownWords: 2 })], 'own-words')).toBe(1)
    expect(tier([pupil({ ownWords: 2 }), pupil({ ownWords: 1 })], 'own-words')).toBe(2)
    expect(tier([pupil({ ownWords: 10 })], 'own-words')).toBe(3)
  })

  it('spoken counts facts taught by voice, at 5, 20 and 50', () => {
    expect(tier([pupil({ notebook: facts(4, 'spoken') })], 'spoken')).toBe(0)
    expect(tier([pupil({ notebook: facts(5, 'spoken') })], 'spoken')).toBe(1)
    expect(tier([pupil({ notebook: facts(20, 'spoken') })], 'spoken')).toBe(2)
    expect(tier([pupil({ notebook: facts(50, 'spoken') })], 'spoken')).toBe(3)
    expect(tier([pupil({ notebook: facts(50) })], 'spoken')).toBe(0)
  })

  it('connected needs a map with no loose fact, at 6, 12 and 24 facts', () => {
    const WORDS =
      'planeta estrela cometa oceano montanha floresta deserto vulcano geleira caverna pantano savana campina lagoa cascata penhasco planalto restinga manguezal cerrado caatinga pampa chapada várzea serrado'.split(
        ' ',
      )
    const linked = (n: number) => Array.from({ length: n }, (_, i) => ({ n: i + 1, text: `O ${WORDS[i]} encontra o ${WORDS[i + 1]}.` }))
    expect(tier([pupil({ notebook: linked(5) })], 'connected')).toBe(0)
    expect(tier([pupil({ notebook: linked(6) })], 'connected')).toBe(1)
    expect(tier([pupil({ notebook: [...linked(11), { n: 12, text: 'Chove muito.' }] })], 'connected')).toBe(0)
    expect(tier([pupil({ notebook: linked(12) })], 'connected')).toBe(2)
    expect(tier([pupil({ notebook: linked(24) })], 'connected')).toBe(3)
  })

  it('does not award a connected English map for shared function words', () => {
    const notebook = ['The sun', 'The moon', 'with water', 'with fire', 'from soil', 'from air'].map((text, i) => ({ n: i + 1, text }))
    const progress = progressOf([pupil({ notebook })], 'en')
    expect(progress.find((a) => a.id === 'connected')?.tier).toBe(0)
  })

  it('corrected at 1, 3 and 10', () => {
    expect(tier([pupil({ corrected: 1 })], 'corrected')).toBe(1)
    expect(tier([pupil({ corrected: 3 })], 'corrected')).toBe(2)
    expect(tier([pupil({ corrected: 10 })], 'corrected')).toBe(3)
  })

  it('doubt-solved counts questions missed and later answered right, at 1, 5 and 15', () => {
    const solved = (n: number) => pupil({ chat: Array.from({ length: n }, (_, i) => [asked(`Q${i}`, false), asked(`Q${i}`, true)]).flat() })
    expect(tier([solved(1)], 'doubt-solved')).toBe(1)
    expect(tier([solved(4)], 'doubt-solved')).toBe(1)
    expect(tier([solved(5)], 'doubt-solved')).toBe(2)
    expect(tier([solved(15)], 'doubt-solved')).toBe(3)
  })

  it('no-doubts needs an exam and no open doubt', () => {
    expect(tier([pupil()], 'no-doubts')).toBe(0)
    expect(tier([pupil({ chat: [round(4)], doubts: ['Q'] })], 'no-doubts')).toBe(0)
    expect(tier([pupil({ chat: [round(4)] })], 'no-doubts')).toBe(1)
  })

  it('first-exam, second-round, score-up and perfect read the exams already shown', () => {
    expect(tier([pupil({ chat: [round(2)] })], 'first-exam')).toBe(1)
    expect(tier([pupil({ scores: [2], examRounds: [1] })], 'second-round')).toBe(0)
    expect(tier([pupil({ scores: [2, 3], examRounds: [1, 2] })], 'second-round')).toBe(1)
    expect(tier([pupil({ scores: [3, 3] })], 'score-up')).toBe(0)
    expect(tier([pupil({ scores: [3, 2, 4] })], 'score-up')).toBe(1)
    expect(tier([pupil({ scores: [5] })], 'perfect')).toBe(0)
    expect(tier([pupil({ scores: [6] })], 'perfect')).toBe(1)
    expect(
      tier(
        [
          pupil({
            attempts: [
              { round: 1, score: 3 },
              { round: 1, score: 6, review: true },
            ],
          }),
        ],
        'perfect',
      ),
    ).toBe(0)
    expect(
      tier(
        [
          pupil({
            attempts: [
              { round: 1, score: 3 },
              { round: 1, score: 5, review: true },
            ],
          }),
        ],
        'score-up',
      ),
    ).toBe(0)
    expect(
      tier(
        [
          pupil({
            attempts: [
              { round: 1, score: 3 },
              { round: 1, score: 5, review: true },
            ],
          }),
        ],
        'second-round',
      ),
    ).toBe(0)
  })

  it('tried-to-trick, source-read, sheet-printed from their counters', () => {
    expect(tier([pupil({ untaught: 1 })], 'tried-to-trick')).toBe(1)
    expect(tier([pupil({ sourceRead: 'opened' })], 'source-read')).toBe(0)
    expect(tier([pupil({ sourceRead: 'taught' })], 'source-read')).toBe(1)
    expect(tier([pupil({ printed: 1 })], 'sheet-printed')).toBe(1)
  })

  it('polymath counts areas of suggested topics only, at 2, 3 and 4', () => {
    expect(tier([pupil({}, 'Juros compostos'), pupil({}, 'Função afim')], 'polymath')).toBe(0)
    expect(tier([pupil({}, 'Juros compostos'), pupil({}, 'Fotossíntese')], 'polymath')).toBe(1)
    expect(tier([pupil({}, 'Juros compostos'), pupil({}, 'Fotossíntese'), pupil({}, 'Minha horta')], 'polymath')).toBe(1)
    expect(tier([pupil({}, 'Juros compostos'), pupil({}, 'Fotossíntese'), pupil({}, 'Era Vargas')], 'polymath')).toBe(2)
    expect(tier([pupil({}, 'Juros compostos'), pupil({}, 'Fotossíntese'), pupil({}, 'Era Vargas'), pupil({}, 'Figuras de linguagem')], 'polymath')).toBe(3)
  })

  it('guess when the notebook keeps a conclusion', () => {
    expect(tier([pupil({ notebook: [...facts(2), { n: 3, text: 'Então...', from: [1, 2] }] })], 'guess')).toBe(1)
  })

  it('reports only the tiers newly reached, and names them with the tier', () => {
    const before = progressOf([pupil({ notebook: facts(9) })])
    const after = progressOf([pupil({ notebook: facts(10) })])
    const earned = newlyEarned(before, after)
    expect(earned.map((p) => [p.id, p.tier])).toEqual([['facts', 1]])
    expect(titleOf(earned[0])).toBe('Caderno grosso · Lápis')
    expect(earned[0].description).toBe('10 fatos no caderno de um mesmo pupilo.')
    expect(newlyEarned(after, after)).toEqual([])
    expect(titleOf(after.find((p) => p.id === 'first-fact') as never)).toBe('Primeira linha')
  })
})

it('words a threshold of one in the singular', () => {
  const why = progressOf([pupil()]).find((p) => p.id === 'why-answered')
  expect(why?.ask).toBe('Você respondeu a uma pergunta de “por quê” ou “como” do pupilo com um fato novo.')
  const corrected = progressOf([pupil({ corrected: 1 })]).find((p) => p.id === 'corrected')
  expect(corrected?.description).toBe('Você mudou um fato que tinha ensinado.')
  expect(corrected?.ask).toBe('Você mudou 3 fatos que tinha ensinado.')
})

it('orders a pupil’s seals by tier, then by the list', () => {
  const seals = sealsOf(pupil({ notebook: facts(25), corrected: 1, scores: [3] }))
  expect(seals.map((s) => [s.id, s.tier])).toEqual([
    ['facts', 2],
    ['first-fact', 1],
    ['corrected', 1],
    ['no-doubts', 1],
    ['first-exam', 1],
  ])
})

it('names and describes the achievements in English', () => {
  const after = progressOf([pupil({ notebook: facts(10), corrected: 1 })], 'en')
  const facts10 = after.find((p) => p.id === 'facts') as never
  expect(titleOf(facts10, 'en')).toBe('Thick notebook · Pencil')
  expect(after.find((p) => p.id === 'facts')?.description).toBe('10 facts in the notebook of one pupil.')
  const corrected = after.find((p) => p.id === 'corrected')
  expect(corrected?.description).toBe('You changed a fact you had taught.')
  expect(corrected?.ask).toBe('You changed 3 facts you had taught.')
  expect(after.find((p) => p.id === 'why-answered')?.ask).toBe('You answered a “why” or “how” question from the pupil with a new fact.')
  expect(titleOf(after.find((p) => p.id === 'first-fact') as never, 'en')).toBe('First line')
})
