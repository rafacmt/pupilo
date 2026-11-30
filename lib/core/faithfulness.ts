import { z } from 'zod'
import type { Line } from './lines'
import type { Locale } from './locale'
import { ask } from './model'
import { clean, type Fact, numbered } from './notebook'
import { report } from './steps'
import { echoes, isQuestion, isReaction, onlyTaughtWords } from './vocabulary'

const verdicts = z.object({ apoiadas: z.array(z.boolean()) })

const JUDGE = `Você confere se um aluno disse apenas o que está no caderno dele. Para cada frase, responda true se tudo o que ela afirma está escrito no caderno, com qualquer palavra. Trocar pronome pelo nome, resumir, falar de um jeito infantil e juntar dois fatos do caderno é permitido. Responda false se a frase traz qualquer informação, termo ou correção que o caderno não tem, mesmo que seja verdade. Conclusão, conta feita com números do caderno, consequência e sinônimo ou nome técnico que o caderno não escreve também são informação nova: false. Devolva um booleano por frase, na ordem.`

async function supported(lines: Line[], facts: Fact[]): Promise<boolean[]> {
  if (!lines.length) return []
  const { apoiadas } = await ask(verdicts, JUDGE, `Caderno:\n${numbered(facts)}\n\nFrases:\n${lines.map((l, i) => `${i + 1}. ${clean(l.text)}`).join('\n')}`)
  return lines.map((_, i) => apoiadas[i] === true)
}

/**
 * Keeps only the lines the pupil may say: a fixed reaction, an echo of `context` (the user's message), a question
 * whose things and names were all taught (curiosity verbs from a closed list are allowed), or a statement that cites a fact and that the judge finds supported by the notebook.
 * A question that cites a fact or ends in "né?" (", right?" in English) asserts something, so it is judged too.
 */
export async function keepSupported(lines: Line[], facts: Fact[], context: string, locale: Locale = 'pt'): Promise<Line[]> {
  const tag = locale === 'pt' ? /\bné\?$/i : /,\s*(right|isn't it|aren't they|doesn't it|don't they|correct)\?$/i
  const judged = lines.filter((l) => facts.some((f) => f.n === l.fact) || tag.test(l.text.trim()))
  const verdict = await supported(judged, facts)
  if (judged.length) report({ kind: 'checked' })
  const passes = (l: Line) => verdict[judged.indexOf(l)]
  return lines.filter((l) =>
    isQuestion(l)
      ? onlyTaughtWords(l.text, facts, context, true, locale) && (!judged.includes(l) || passes(l))
      : judged.includes(l)
        ? passes(l)
        : isReaction(l, locale) || echoes(l.text, context, locale),
  )
}
