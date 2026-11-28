import { type Line, REACTIONS } from './lines'
import type { Fact } from './notebook'

/** Function words and conversation words the pupil may use without having been taught them. Kept in Portuguese: they are what it says. */
const FREE_WORDS = new Set(
  `a o as os um uma uns umas de do da dos das em no na nos nas ao aos para pra pro com sem sobre entre ate desde por que porque como qual quais quando onde quem quanto quanta
  e ou mas se so ja ainda mais menos muito muita pouco pouca todo toda todos todas tudo nada isso isto aquilo esse essa este esta ele ela eles elas voce eu me te meu minha seu sua
  sim nao entao tambem mesmo sempre nunca antes agora depois dai ue hmm ah eh ne la aqui ali
  e era foi sao ser esta estao estar tem ter tinha vem vir vai ir fica ficar faz fazer acontece acontecer funciona serve precisa existe vale valer parece parecem quer dizer significa
  disse falou ensinou entendi entender sei saber certo errado verdade coisa coisas jeito tipo lado vez vezes exemplo diferente diferentes igual iguais dois duas outro outra
  dela dele pelo pela num numa disso nisso desse dessa esses essas aquele aquela pode podem assim cada nem bem feito feita unico unica nenhum nenhuma alguma algum acho aprendi caderno diz lugar`.split(
    /\s+/,
  ),
)

/** Lowercase words without accents. */
export const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

/** The words of `text` that carry content: not function words, and at least three letters ("Lua", "Sol"). */
export const contentWords = (text: string) => words(text).filter((w) => w.length >= 3 && !FREE_WORDS.has(w))

/** The key a word matches by when it has five letters or more and no digit: its first four letters ("rotação", "rotacionar"). */
export const rootOf = (w: string) => (w.length >= 5 && !/\d/.test(w) ? w.slice(0, 4) : null)

export const isQuestion = (l: Line) => l.text.trim().endsWith('?')
export const isReaction = (l: Line) => REACTIONS.includes(l.text.trim())

/** Words for an echo, where a number with its decimal mark, thousands mark or percent sign ("29,5", "1.000", "10%") is one word. */
const tokens = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .match(/\d+(?:[.,]\d+)*%?|\p{L}+/gu) ?? []

const OPENERS = new Set(['nossa', 'uau', 'eita', 'caramba', 'entao', 'serio', 'ue', 'oxe', 'que', 'e', 'mas'])

/**
 * True when `text`, after an exclamation such as "Nossa," or "Então", is a run of two to ten consecutive words
 * of `source`. An echo of the user's own words carries nothing from outside, so it needs no judge.
 */
export function echoes(text: string, source: string): boolean {
  const said = tokens(text)
  while (said.length && OPENERS.has(said[0] ?? '')) said.shift()
  if (said.length < 2 || said.length > 10) return false
  const from = tokens(source)
  return from.some((_, i) => said.every((w, j) => from[i + j] === w))
}

/**
 * Words of curiosity a question may use without having been taught: verbs and ideas for imagining a change
 * ("e se a Lua parasse?"). Things and names in a question must still come from the notebook. Statements never
 * get this list.
 */
const CURIOUS_WORDS = new Set(
  `parar parasse parassem parou sumir sumisse sumissem sumiu dobrar dobrasse dobrassem dobrou inverter invertesse invertessem inverteu
  maior maiores menor menores rapido rapida rapidos rapidas devagar perto longe sempre nunca antes depois
  aconteceria aconteceriam acontecesse mudaria mudasse seria seriam ficaria ficariam teria teriam liga ligam junta juntam ver`.split(/\s+/),
)

/**
 * True when every word of `text` was taught: it is in the facts or in `context`, shares a four-letter root
 * with a taught word of five letters or more, or is a function word. Digits must appear as written. With `curious`,
 * a question may also use the closed list of curiosity words.
 */
export function onlyTaughtWords(text: string, facts: Fact[], context: string, curious = false): boolean {
  const taughtWords = new Set(words(`${facts.map((f) => f.text).join(' ')} ${context}`))
  const roots = new Set([...taughtWords].map(rootOf))
  return words(text).every(
    (w) =>
      /^[a-z0-9]+$/.test(w) && (FREE_WORDS.has(w) || (curious && CURIOUS_WORDS.has(w)) || taughtWords.has(w) || (rootOf(w) !== null && roots.has(rootOf(w)))),
  )
}
