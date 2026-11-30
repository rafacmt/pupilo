import { summarise } from '../components/insights/summary'
import { QUESTIONS } from '../components/room/useExam'
import type { Locale } from './core/locale'
import { taught } from './core/notebook'
import { personalPupils } from './examples'
import { alone, knowledgeMap } from './map'
import { documentLocale } from './preferences'
import { areaOf, type PupilRecord } from './pupils'

/**
 * Achievements for what the user did while teaching, computed from the records in the browser. None depends on
 * whether a taught fact is true, and none on days, time of use or anything in a row. Exam results are used only
 * as they are already shown.
 */
export type AchievementId =
  | 'first-fact'
  | 'facts'
  | 'why-answered'
  | 'own-words'
  | 'spoken'
  | 'connected'
  | 'corrected'
  | 'doubt-solved'
  | 'no-doubts'
  | 'first-exam'
  | 'second-round'
  | 'score-up'
  | 'perfect'
  | 'tried-to-trick'
  | 'polymath'
  | 'source-read'
  | 'sheet-printed'
  | 'guess'

/** The names of the three tiers of a tiered achievement. */
export const TIER_NAMES = ['Lápis', 'Caneta', 'Nanquim']
const TIER_NAMES_EN = ['Pencil', 'Pen', 'Ink']

type Definition = {
  id: AchievementId
  name: string
  /** What the user did, for a tier's threshold. */
  description: string | ((n: number) => string)
  /** One threshold per tier, lowest first. An achievement without tiers has one threshold. */
  tiers: number[]
  value: (pupils: PupilRecord[], summary: ReturnType<typeof summarise>, locale: Locale) => number
  /** The name and description in English. */
  en: { name: string; description: string | ((n: number) => string) }
}

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)
const any = (yes: boolean) => (yes ? 1 : 0)
const most = (numbers: number[]) => Math.max(0, ...numbers)

export const ACHIEVEMENTS: Definition[] = [
  {
    id: 'first-fact',
    name: 'Primeira linha',
    description: 'Você ensinou o primeiro fato a um pupilo.',
    tiers: [1],
    value: (_, s) => s.totals.facts,
    en: { name: 'First line', description: 'You taught a pupil its first fact.' },
  },
  {
    id: 'facts',
    name: 'Caderno grosso',
    description: (n) => `${n} fatos no caderno de um mesmo pupilo.`,
    tiers: [10, 25, 40],
    value: (pupils) => most(pupils.map((p) => taught(p.notebook).length)),
    en: { name: 'Thick notebook', description: (n) => `${n} facts in the notebook of one pupil.` },
  },
  {
    id: 'why-answered',
    name: 'Respondeu o porquê',
    description: (n) => `Você respondeu a ${n === 1 ? 'uma pergunta' : `${n} perguntas`} de “por quê” ou “como” do pupilo com um fato novo.`,
    tiers: [1, 10, 30],
    value: (_, s) => s.teaching.answered,
    en: {
      name: 'Answered the why',
      description: (n) => `You answered ${n === 1 ? 'a' : n} “why” or “how” ${n === 1 ? 'question' : 'questions'} from the pupil with a new fact.`,
    },
  },
  {
    id: 'own-words',
    name: 'Suas palavras',
    description: (n) => `O pupilo pediu e você explicou de novo, com as suas palavras, ${n === 1 ? 'uma vez' : `${n} vezes`}.`,
    tiers: [1, 3, 10],
    value: (pupils) => sum(pupils.map((p) => p.ownWords ?? 0)),
    en: { name: 'Your own words', description: (n) => `The pupil asked and you explained again, in your own words, ${n === 1 ? 'once' : `${n} times`}.` },
  },
  {
    id: 'spoken',
    name: 'Aula falada',
    description: (n) => `${n} fatos ensinados por voz.`,
    tiers: [5, 20, 50],
    value: (_, s) => s.teaching.how.spoken,
    en: { name: 'Spoken lesson', description: (n) => `${n} facts taught by voice.` },
  },
  {
    id: 'connected',
    name: 'Tudo ligado',
    description: (n) => `Um mapa com ${n} fatos ou mais e nenhum fato solto.`,
    tiers: [6, 12, 24],
    value: (pupils, _summary, locale) => most(pupils.map((p) => (alone(knowledgeMap(p.notebook, [], locale)).length ? 0 : taught(p.notebook).length))),
    en: { name: 'All connected', description: (n) => `A map with ${n} facts or more and no fact on its own.` },
  },
  {
    id: 'corrected',
    name: 'Segunda versão',
    description: (n) => `Você mudou ${n === 1 ? 'um fato' : `${n} fatos`} que tinha ensinado.`,
    tiers: [1, 3, 10],
    value: (_, s) => s.teaching.corrected,
    en: { name: 'Second draft', description: (n) => `You changed ${n === 1 ? 'a fact' : `${n} facts`} you had taught.` },
  },
  {
    id: 'doubt-solved',
    name: 'Dúvida resolvida',
    description: (n) => (n === 1 ? 'Uma dúvida voltou da prova e o pupilo aprendeu depois.' : `${n} dúvidas voltaram da prova e o pupilo aprendeu depois.`),
    tiers: [1, 5, 15],
    value: (_, s) => s.learned,
    en: {
      name: 'Question solved',
      description: (n) =>
        n === 1
          ? 'A question came back from the exam and the pupil learned it later.'
          : `${n} questions came back from the exam and the pupil learned them later.`,
    },
  },
  {
    id: 'no-doubts',
    name: 'Sem dúvidas abertas',
    description: 'Um pupilo fez prova e não tem nenhuma dúvida aberta.',
    tiers: [1],
    value: (_, s) => any(s.pupils.some((p) => p.scores.length > 0 && p.doubts === 0)),
    en: { name: 'No open questions', description: 'A pupil took an exam and has no open question.' },
  },
  {
    id: 'first-exam',
    name: 'Primeira prova',
    description: 'Um pupilo seu fez a primeira prova.',
    tiers: [1],
    value: (_, s) => s.totals.exams,
    en: { name: 'First exam', description: 'A pupil of yours took its first exam.' },
  },
  {
    id: 'second-round',
    name: 'Segunda rodada',
    description: 'Um pupilo seu fez a segunda rodada.',
    tiers: [1],
    value: (_, s) => any(s.pupils.some((p) => p.history.some((a) => !a.review && (a.round ?? 1) >= 2))),
    en: { name: 'Second round', description: 'A pupil of yours took the second round.' },
  },
  {
    id: 'score-up',
    name: 'Nota subiu',
    description: 'Uma rodada teve nota maior que a anterior.',
    tiers: [1],
    value: (_, s) => any(s.pupils.some((p) => p.scores.some((score, i) => i > 0 && score > p.scores[i - 1]))),
    en: { name: 'Score went up', description: 'A round scored higher than the one before.' },
  },
  {
    id: 'perfect',
    name: 'Seis de seis',
    description: 'Um pupilo seu respondeu as 6 perguntas de uma rodada.',
    tiers: [1],
    value: (_, s) => any(s.pupils.some((p) => p.scores.includes(QUESTIONS))),
    en: { name: 'Six out of six', description: 'A pupil of yours answered all 6 questions in a round.' },
  },
  {
    id: 'tried-to-trick',
    name: 'Pegadinha',
    description: 'Você perguntou algo que o caderno não tinha e o pupilo disse que não sabia.',
    tiers: [1],
    value: (pupils) => sum(pupils.map((p) => p.untaught ?? 0)),
    en: { name: 'Trick question', description: 'You asked something the notebook did not have and the pupil said it did not know.' },
  },
  {
    id: 'polymath',
    name: 'Várias áreas',
    description: (n) => `Pupilos em ${n} áreas de estudo.`,
    tiers: [2, 3, 4],
    value: (pupils) => new Set(pupils.flatMap((p) => areaOf(p.topic) ?? [])).size,
    en: { name: 'Many areas', description: (n) => `Pupils in ${n} study areas.` },
  },
  {
    id: 'source-read',
    name: 'Foi à fonte',
    description: 'Você abriu uma fonte e depois ensinou.',
    tiers: [1],
    value: (pupils) => any(pupils.some((p) => p.sourceRead === 'taught')),
    en: { name: 'Went to the source', description: 'You opened a source and then taught.' },
  },
  {
    id: 'sheet-printed',
    name: 'No papel',
    description: 'Você imprimiu a folha de estudo.',
    tiers: [1],
    value: (pupils) => sum(pupils.map((p) => p.printed ?? 0)),
    en: { name: 'On paper', description: 'You printed the study sheet.' },
  },
  {
    id: 'guess',
    name: 'Ligou os pontos',
    description: 'O pupilo guardou uma conclusão tirada dos seus fatos.',
    tiers: [1],
    value: (pupils) => any(pupils.some((p) => p.notebook.some((f) => f.from))),
    en: { name: 'Connected the dots', description: 'The pupil kept a conclusion drawn from your facts.' },
  },
]

/**
 * One achievement for a set of records: its value, the tier reached (0 when not yet earned), the next threshold, and
 * its description for the tier reached (`description`) and for the next one (`ask`, `null` at the top tier).
 */
export type Progress = {
  id: AchievementId
  name: string
  description: string
  ask: string | null
  value: number
  tier: number
  tiers: number[]
  next: number | null
}

function achievementsFor(pupils: PupilRecord[], locale: Locale): Progress[] {
  const summary = summarise(pupils)
  return ACHIEVEMENTS.map((a) => {
    const { id, tiers, value } = a
    const { name, description } = locale === 'pt' ? a : a.en
    const v = value(pupils, summary, locale)
    const tier = tiers.filter((t) => v >= t).length
    const next = tiers[tier] ?? null
    const told = (n: number) => (typeof description === 'string' ? description : description(n))
    return { id, name, description: told(tiers[Math.max(0, tier - 1)]), ask: next === null ? null : told(next), value: v, tier, tiers, next }
  })
}

export const progressOf = (pupils: PupilRecord[], locale: Locale = 'pt') => achievementsFor(personalPupils(pupils), locale)

export const pupilAchievements = (pupil: PupilRecord, locale: Locale = 'pt') => achievementsFor([pupil], locale)

/** The tiers reached in `after` that were not reached in `before`, each achievement at most once, at its new tier. */
export const newlyEarned = (before: Progress[], after: Progress[]) => after.filter((a) => a.tier > (before.find((b) => b.id === a.id)?.tier ?? 0))

/** The full name of an earned achievement, with its tier name in `locale` when it has tiers: "Caderno grosso · Caneta". */
export const titleOf = (p: Progress, locale: Locale = 'pt') =>
  p.tiers.length > 1 && p.tier > 0 ? `${p.name} · ${(locale === 'pt' ? TIER_NAMES : TIER_NAMES_EN)[p.tier - 1]}` : p.name

/**
 * The achievements one pupil's record earns alone, highest tier first and then in list order: the seals pressed
 * into its cover, which shows the first three. The record keeps no date for an achievement, so none comes first by
 * being newer.
 */
export const sealsOf = (pupil: PupilRecord) =>
  pupilAchievements(pupil, documentLocale())
    .flatMap((p) => (p.tier > 0 ? [{ id: p.id, tier: p.tier as 1 | 2 | 3 }] : []))
    .sort((a, b) => b.tier - a.tier)
