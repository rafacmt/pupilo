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

/** The user's title, by the number of achievements earned. `from` is the count where each title starts. */
export const TITLES = [
  { name: 'Monitor', line: 'Começou a ensinar.', from: 0 },
  { name: 'Professor', line: 'Tem as primeiras conquistas.', from: 3 },
  { name: 'Mestre', line: 'Tem boa parte das conquistas.', from: 8 },
  { name: 'Catedrático', line: 'Tem quase todas as conquistas.', from: 14 },
]

/** The title for `earned` achievements, and the next one with the count it starts at, if any. */
export function titleFor(earned: number) {
  const at = TITLES.findLastIndex((t) => earned >= t.from)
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
