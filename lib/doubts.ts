import type { Fact } from './core/notebook'

const list = (ns: number[]) => ns.join(', ').replace(/, (?=[^,]*$)/, ' e ')

/**
 * What the pupil says about the facts it used for an exam answer that was not accepted: their numbers and their
 * text as the notebook holds them now, or that it found none. The same words for every answer, whatever the facts
 * say: it never judges a fact, and it says nothing about the criterion or a right answer.
 */
export function usedFacts(marked: number[], notebook: Fact[]): string {
  if (!marked.length) return 'Não achei nenhum fato do caderno para essa.'
  const texts = marked.flatMap((n) => notebook.filter((f) => f.n === n && !f.from).map((f) => `“${f.text}”`))
  const which = marked.length === 1 ? `o fato ${marked[0]}` : `os fatos ${list(marked)}`
  if (!texts.length) return `Eu usei ${which} para responder, e ${marked.length === 1 ? 'ele não está' : 'eles não estão'} mais no caderno.`
  return `Eu usei ${which} para responder: ${texts.join(' ')}`
}
