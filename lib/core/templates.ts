import { z } from 'zod'
import { ask } from './model'
import type { Template } from './moves'
import { clean, type Fact, numbered } from './notebook'

const span = z.object({ x: z.string(), y: z.string().nullable() })

const SPAN = `Você escolhe um trecho do caderno de um aluno, para ele montar uma pergunta ao professor. Copie letra por letra, sem mudar nada e sem o artigo da frente (o, a, os, as).
x: um nome de coisa (substantivo, com o complemento se tiver), tirado de um fato em foco.
y: só quando o pedido falar de y.`

const WANTED: Record<Template, string> = {
  kind: 'x: uma coisa de que dá para perguntar "que tipo?".',
  more: 'x: a coisa mais importante do fato em foco.',
  after: 'x: algo que acontece (um processo, uma etapa, uma ação com nome). Se não houver, uma coisa qualquer do fato.',
  before: 'x: algo que acontece (um processo, uma etapa, uma ação com nome). Se não houver, uma coisa qualquer do fato.',
  without:
    'x: uma coisa que o fato diz que é usada, necessária ou que faz parte. Nunca quem faz a ação da frase. y: quem faz a ação da frase (o sujeito), do mesmo fato.',
  difference: 'x e y: duas coisas diferentes do caderno, do mesmo tipo, que dá para comparar. y pode vir de outro fato.',
}

type Article = '' | 'a' | 'o' | 'as' | 'os'
const ARTICLES: Record<string, Exclude<Article, ''>> = {
  a: 'a',
  da: 'a',
  na: 'a',
  pela: 'a',
  à: 'a',
  uma: 'a',
  essa: 'a',
  toda: 'a',
  o: 'o',
  do: 'o',
  no: 'o',
  pelo: 'o',
  ao: 'o',
  um: 'o',
  esse: 'o',
  todo: 'o',
  as: 'as',
  das: 'as',
  nas: 'as',
  pelas: 'as',
  às: 'as',
  essas: 'as',
  todas: 'as',
  os: 'os',
  dos: 'os',
  nos: 'os',
  pelos: 'os',
  aos: 'os',
  esses: 'os',
  todos: 'os',
}
const OF = { '': 'de', a: 'da', o: 'do', as: 'das', os: 'dos' }
const THIS = { a: 'é essa', o: 'é esse', as: 'são essas', os: 'são esses' }

/** A phrase found in the notebook, with the article it takes there and whether it opens a fact (is its subject). */
export type Phrase = { x: string; article: Article; subject: boolean }

/** Finds `wanted` as whole words in the facts. The model only points; the words come from the notebook. */
export function findPhrase(facts: Fact[], wanted: string | null): Phrase | null {
  const target = clean(wanted ?? '')
    .replace(/^(o|a|os|as|um|uma)\s+/i, '')
    .toLowerCase()
  if (target.length < 2) return null
  let found: Phrase | null = null
  for (const { text } of facts) {
    const lower = text.toLowerCase()
    for (let i = lower.indexOf(target); i >= 0; i = lower.indexOf(target, i + 1)) {
      if (/[\p{L}\p{N}]/u.test((text[i - 1] ?? ' ') + (text[i + target.length] ?? ' '))) continue
      const before = text.slice(0, i).trim().split(' ')
      const article = ARTICLES[before.at(-1)?.toLowerCase() ?? ''] ?? ''
      found ??= { x: text.slice(i, i + target.length), article, subject: false }
      found.article ||= article
      found.subject ||= before.length === 1
    }
  }
  return found
}

const named = (p: Phrase) => (p.article ? `${p.article} ${p.x}` : p.x)

const DEPENDENT = /^(proprio|propria|proprios|proprias|mesmo|mesma|outro|outra|cada|seu|sua|todo|toda)\b/

/** A phrase that cannot stand alone in a question, such as "próprio eixo". */
const dangling = (p: Phrase) =>
  DEPENDENT.test(
    p.x
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''),
  )

/** Writes the template question, or null when the phrase would not read as a question on its own. */
export function templateQuestion(template: Template, x: Phrase | null, y: Phrase | null): string | null {
  if ((x && dangling(x)) || (y && dangling(y))) return null
  if (!x) return 'Tem mais alguma coisa sobre isso?'
  if (template === 'kind') return x.article ? `E que tipo de ${x.x} ${THIS[x.article]} ${x.x}?` : `E que tipo de ${x.x}?`
  if (template === 'after') return `E depois ${OF[x.article]} ${x.x}, o que acontece?`
  if (template === 'before') return `Antes ${OF[x.article]} ${x.x}, o quê?`
  if (template === 'difference' && y && y.x.toLowerCase() !== x.x.toLowerCase()) return `Qual a diferença entre ${named(x)} e ${named(y)}?`
  if (template === 'without' && !x.subject) return `E sem ${named(x)}? O que acontece${y?.subject ? ` com ${named(y)}` : ''}?`
  return `Tem mais alguma coisa sobre ${named(x)}?`
}

/**
 * One model call picks the phrases; code checks they are in the notebook and writes the question. The difference
 * template is kept only when the user's `message` named both things, so the pupil never compares two things at random.
 */
export async function askTemplate(template: Template, facts: Fact[], focus: number[], message = ''): Promise<string | null> {
  const picked = await ask(span, SPAN, `Caderno:\n${numbered(facts)}\n\nFatos em foco: ${focus.join(', ')}\n\n${WANTED[template]}`)
  const x = findPhrase(facts, picked.x)
  const y = findPhrase(facts, picked.y)
  const said = message.toLowerCase()
  if (template === 'difference' && !(x && y && said.includes(x.x.toLowerCase()) && said.includes(y.x.toLowerCase()))) return null
  return templateQuestion(template, x, y)
}
