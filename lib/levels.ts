import { summarise, WHY_OR_HOW } from '../components/insights/summary'
import { QUESTIONS } from '../components/room/useExam'
import type { Locale } from './core/locale'
import { taught } from './core/notebook'
import { personalPupils } from './examples'
import type { PupilRecord } from './pupils'

/** A pupil's level, from what its exams show: created, tested once, at least 4 of 6 in a round, 6 of 6. `en` is the same in English. */
export const LEVELS = [
  { name: 'Calouro', line: 'Ainda não fez prova.', en: { name: 'Freshman', line: 'Has not taken an exam yet.' } },
  { name: 'Aprendiz', line: 'Já fez prova.', en: { name: 'Apprentice', line: 'Has taken an exam.' } },
  {
    name: 'Veterano',
    line: 'Respondeu a pelo menos 4 das 6 perguntas de uma rodada.',
    en: { name: 'Veteran', line: 'Answered at least 4 of the 6 questions in a round.' },
  },
  { name: 'Especialista', line: 'Respondeu as 6 perguntas de uma rodada.', en: { name: 'Expert', line: 'Answered all 6 questions in a round.' } },
]

/** The one pass mark: at least 4 of 6 on the first attempt of a round makes a pupil Veterano. */
export const PASSED = 4

export function levelOf(pupil: PupilRecord): 1 | 2 | 3 | 4 {
  const scores = summarise([pupil]).pupils[0].scores
  if (scores.includes(QUESTIONS)) return 4
  if (scores.some((s) => s >= PASSED)) return 3
  return scores.length ? 2 : 1
}

/**
 * The user's title, from what their pupils showed in exams: the levels of different topics, each topic counted
 * once at its best pupil. `line` says what each title takes and `goal` says it as a step still to take; achievements no longer decide it. `en` is the same in English.
 */
export const TITLES = [
  { name: 'Monitor', line: 'Começou a ensinar.', goal: 'Comece a ensinar.', en: { name: 'Tutor', line: 'Started teaching.', goal: 'Start teaching.' } },
  {
    name: 'Professor',
    line: 'Um pupilo chegou a Veterano.',
    goal: 'Leve um pupilo a Veterano.',
    en: { name: 'Teacher', line: 'A pupil reached Veteran.', goal: 'Bring a pupil to Veteran.' },
  },
  {
    name: 'Mestre',
    line: 'Dois assuntos em Veterano, ou um em Especialista.',
    goal: 'Leve dois assuntos a Veterano, ou um a Especialista.',
    en: { name: 'Master', line: 'Two topics at Veteran, or one at Expert.', goal: 'Bring two topics to Veteran, or one to Expert.' },
  },
  {
    name: 'Catedrático',
    line: 'Três assuntos em Especialista.',
    goal: 'Leve três assuntos a Especialista.',
    en: { name: 'Professor', line: 'Three topics at Expert.', goal: 'Bring three topics to Expert.' },
  },
]

/** The title the user's pupils earn, and the next one, if any, named in `locale`. */
export function titleFor(pupils: PupilRecord[], locale: Locale = 'pt') {
  const best = new Map<string, number>()
  for (const p of personalPupils(pupils)) {
    const topic = p.topic.trim().toLowerCase()
    best.set(topic, Math.max(best.get(topic) ?? 0, levelOf(p)))
  }
  const levels = [...best.values()]
  const veteran = levels.filter((l) => l >= 3).length
  const expert = levels.filter((l) => l === 4).length
  const at = expert >= 3 ? 3 : veteran >= 2 || expert >= 1 ? 2 : veteran >= 1 ? 1 : 0
  const named = (t: (typeof TITLES)[number]) => (locale === 'pt' ? t : t.en)
  return { at, title: named(TITLES[at]), next: TITLES[at + 1] ? named(TITLES[at + 1]) : null }
}

export type Mission = 'first-fact' | 'five-facts' | 'answer-why' | 'first-exam' | 'solve-doubt' | 'new-round' | 'none'

/** The one next step for a pupil, from its state alone, in a fixed order. A suggestion: it blocks nothing. */
export function missionOf(pupil: PupilRecord): Mission {
  const facts = taught(pupil.notebook).length
  if (!facts) return 'first-fact'
  if (facts < 5) return 'five-facts'
  const last = pupil.chat.findLast((m) => m.from === 'pupil' || m.from === 'noted')
  if (last?.from === 'pupil' && WHY_OR_HOW.test(last.text)) return 'answer-why'
  if (!summarise([pupil]).pupils[0].scores.length) return 'first-exam'
  if (pupil.doubts.length) return 'solve-doubt'
  if (pupil.invited) return 'new-round'
  return 'none'
}

/** The line for a mission, with the pupil's name. */
export const MISSIONS: Record<Mission, (name: string) => string> = {
  'first-fact': (name) => `Ensine o primeiro fato a ${name}.`,
  'five-facts': (name) => `Ensine até ${name} ter 5 fatos.`,
  'answer-why': (name) => `Responda à pergunta de ${name}.`,
  'first-exam': (name) => `Faça a primeira prova de ${name}.`,
  'solve-doubt': () => 'Explique uma dúvida que voltou da prova.',
  'new-round': (name) => `Comece uma rodada nova com ${name}.`,
  none: (name) => `Continue ensinando ${name}.`,
}

const MISSIONS_EN: Record<Mission, (name: string) => string> = {
  'first-fact': (name) => `Teach ${name} its first fact.`,
  'five-facts': (name) => `Teach ${name} until it has 5 facts.`,
  'answer-why': (name) => `Answer ${name}'s question.`,
  'first-exam': (name) => `Give ${name} its first exam.`,
  'solve-doubt': () => 'Explain a question that came back from the exam.',
  'new-round': (name) => `Start a new round with ${name}.`,
  none: (name) => `Keep teaching ${name}.`,
}

/** The line for a mission in `locale`, with the pupil's name. */
export const missionLine = (mission: Mission, name: string, locale: Locale = 'pt') => (locale === 'pt' ? MISSIONS : MISSIONS_EN)[mission](name)
