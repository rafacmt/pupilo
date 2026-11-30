import type { Locale } from './core/locale'
import type { Fact } from './core/notebook'
import { localDay, type PupilRecord } from './pupils'

const list = (ns: number[], and = ' e ') => ns.join(', ').replace(/, (?=[^,]*$)/, and)

/**
 * What the pupil says about the facts it used for an exam answer that was not accepted: their numbers and their
 * text as the notebook holds them now, or that it found none. The same words for every answer, whatever the facts
 * say: it never judges a fact, and it says nothing about the criterion or a right answer.
 */
export function usedFacts(marked: number[], notebook: Fact[], locale: Locale = 'pt'): string {
  const texts = marked.flatMap((n) => notebook.filter((f) => f.n === n && !f.from).map((f) => `“${f.text}”`))
  if (locale === 'en') {
    if (!marked.length) return "I didn't find any fact in the notebook for this one."
    const which = marked.length === 1 ? `fact ${marked[0]}` : `facts ${list(marked, ' and ')}`
    if (!texts.length) return `I used ${which} to answer, and ${marked.length === 1 ? "it's" : "they're"} not in the notebook anymore.`
    return `I used ${which} to answer: ${texts.join(' ')}`
  }
  if (!marked.length) return 'Não achei nenhum fato do caderno para essa.'
  const which = marked.length === 1 ? `o fato ${marked[0]}` : `os fatos ${list(marked)}`
  if (!texts.length) return `Eu usei ${which} para responder, e ${marked.length === 1 ? 'ele não está' : 'eles não estão'} mais no caderno.`
  return `Eu usei ${which} para responder: ${texts.join(' ')}`
}

/**
 * The open doubts of `pupil` when the exam that left them was taken on a day before `today`: how many, and that
 * day. `null` otherwise. It states a fact about the record; it counts no days and keeps no streak.
 */
export function returningDoubts(pupil: PupilRecord, today = localDay()): { count: number; day: string } | null {
  const day = pupil.attempts?.at(-1)?.day
  return pupil.doubts.length && day && day < today ? { count: pupil.doubts.length, day } : null
}

/** The pupil's line on the first doubt card when its doubts came back from an earlier day. */
export function returningLine({ count, day }: { count: number; day: string }, locale: Locale = 'pt'): string {
  const [y, m, d] = day.split('-').map(Number)
  const date = new Date(y, m - 1, d).toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en-US', { day: 'numeric', month: 'long' })
  if (locale === 'en') return `I came back with ${count === 1 ? '1 question' : `${count} questions`} from the exam on ${date}.`
  return `Voltei com ${count === 1 ? '1 dúvida' : `${count} dúvidas`} da prova de ${date}.`
}
