import { summarise, WHY_OR_HOW } from '../components/insights/summary'
import { QUESTIONS } from '../components/room/useExam'
import { taught } from './core/notebook'
import type { PupilRecord } from './pupils'

/** A pupil's level, from what its exams show: created, tested once, at least 4 of 6 in a round, 6 of 6. */
export const LEVELS = [
  { name: 'Calouro', line: 'Acabou de chegar. O caderno está no começo.' },
  { name: 'Aprendiz', line: 'Já foi testado pelos especialistas uma vez.' },
  { name: 'Veterano', line: 'Respondeu a pelo menos 4 das 6 perguntas de uma rodada.' },
  { name: 'Especialista', line: 'Respondeu as 6 perguntas de uma rodada.' },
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
 * once at its best pupil. `line` says what each title takes; achievements no longer decide it.
 */
export const TITLES = [
  { name: 'Monitor', line: 'Começou a ensinar.' },
  { name: 'Professor', line: 'Um pupilo chegou a Veterano.' },
  { name: 'Mestre', line: 'Dois assuntos em Veterano, ou um em Especialista.' },
  { name: 'Catedrático', line: 'Três assuntos em Especialista.' },
]

/** The title the user's pupils earn, and the next one, if any. */
export function titleFor(pupils: PupilRecord[]) {
  const best = new Map<string, number>()
  for (const p of pupils) {
    const topic = p.topic.trim().toLowerCase()
    best.set(topic, Math.max(best.get(topic) ?? 0, levelOf(p)))
  }
  const levels = [...best.values()]
  const veteran = levels.filter((l) => l >= 3).length
  const expert = levels.filter((l) => l === 4).length
  const at = expert >= 3 ? 3 : veteran >= 2 || expert >= 1 ? 2 : veteran >= 1 ? 1 : 0
  return { title: TITLES[at], next: TITLES[at + 1] ?? null }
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
  'five-facts': (name) => `Chegue a 5 fatos no caderno de ${name}.`,
  'answer-why': (name) => `Responda a um “por quê” de ${name}.`,
  'first-exam': (name) => `Leve ${name} para a primeira prova.`,
  'solve-doubt': () => 'Explique uma dúvida que voltou da prova.',
  'new-round': (name) => `Comece uma rodada nova com ${name}.`,
  none: () => 'Nada pendente. Ensine o que quiser.',
}
