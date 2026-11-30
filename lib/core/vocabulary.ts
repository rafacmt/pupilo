import { type Line, linesFor } from './lines'
import type { Locale } from './locale'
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

/** The same kind of words in English, written as `words` gives them: lower case, no apostrophe ("don't" is "don" and "t"). */
const FREE_WORDS_EN = new Set(
  `a an the of in on at to for from with without about between until since by that which what who whom whose when where why how how much how many
  and or but if so just already still more less much many very little few all every each everything nothing this that these those it its he she they them his her their you your i me my mine we us our
  yes no not then also same always never before now after there here oh hmm huh ah okay ok right well
  is are was were be been being am has have had do does did doing can could will would should may might must
  comes come goes go stays stay makes make happens happen happened works work serves needs need exists exist seems seem means mean want wants say says
  said told taught get got understand understood know knew sure wrong true thing things way kind side time times example different same two other another
  than like because one only both either neither any some none something anything learned learnt notebook place t s don doesn didn isn aren wasn weren can couldn won wouldn ll ve re d m`.split(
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

const freeWords = (locale: Locale) => (locale === 'pt' ? FREE_WORDS : FREE_WORDS_EN)

/** The words of `text` that carry content: not function words, and at least three letters ("Lua", "Sol"). */
export const contentWords = (text: string, locale: Locale = 'pt') => words(text).filter((w) => w.length >= 3 && !freeWords(locale).has(w))

/** An English plural as its singular, by spelling only: "moons" is "moon", "boxes" "box", "bodies" "body"; "glass" stays. */
export const singular = (w: string) =>
  w.length <= 3 ? w : w.endsWith('ies') ? `${w.slice(0, -3)}y` : /(s|x|z|ch|sh)es$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w

/**
 * The key a word matches by when it has five letters or more and no digit. In Portuguese, its first four letters
 * ("rotação", "rotacionar"). In English, where four letters join too much ("photo", "photosynthesis"), the first five
 * letters of its singular ("rotate", "rotation"; "planets", "planet").
 */
export const rootOf = (w: string, locale: Locale = 'pt') => {
  const base = locale === 'pt' ? w : singular(w)
  return base.length >= 5 && !/\d/.test(base) ? base.slice(0, locale === 'pt' ? 4 : 5) : null
}

export const isQuestion = (l: Line) => l.text.trim().endsWith('?')
export const isReaction = (l: Line, locale: Locale = 'pt') => linesFor(locale).REACTIONS.includes(l.text.trim())

/** Keep signed numbers, their written separators and their unit together in either language. */
const tokens = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/−/g, '-')
    .match(/[+-]?\d+(?:[.,]\d+)*(?:\s*%|[\p{L}\p{N}]*)|\p{L}[\p{L}\p{N}]*/gu)
    ?.map((w) => w.replace(/\s+%$/, '%')) ?? []

const OPENERS = new Set(['nossa', 'uau', 'eita', 'caramba', 'entao', 'serio', 'ue', 'oxe', 'que', 'e', 'mas'])
const OPENERS_EN = new Set(['wow', 'whoa', 'oh', 'so', 'really', 'huh', 'what', 'and', 'but', 'okay', 'ok'])

/**
 * True when `text`, after an exclamation such as "Nossa," or "Então", is a run of two to ten consecutive words
 * of `source`. An echo of the user's own words carries nothing from outside, so it needs no judge.
 */
export function echoes(text: string, source: string, locale: Locale = 'pt'): boolean {
  const said = tokens(text)
  const openers = locale === 'pt' ? OPENERS : OPENERS_EN
  while (said.length && openers.has(said[0] ?? '')) said.shift()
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

/** The same closed list in English: imagining a change, comparing, time, and linking two facts. */
const CURIOUS_WORDS_EN = new Set(
  `stop stops stopped stopping vanish vanishes vanished vanishing disappear disappeared double doubles doubled doubling invert inverted inverting reverse reversed
  bigger biggest smaller smallest faster fastest slower slowest nearer nearest closer closest farther further longer shorter
  always never before after sooner later
  would happen happens change changed changes connect connects connected link links linked join joins joined relate relates related together see`.split(/\s+/),
)

const PT_VERB_ENDINGS = /(ando|aram|aria|avam|ava|asse|ou|am|ar|a|endo|eram|eria|esse|eu|em|er|e|indo|iram|iria|isse|iu|ir)$/

/** Whole stems with known endings. Search and map ranking may still use the looser prefix in rootOf. */
function wordForms(word: string, locale: Locale): string[] {
  if (!/^[a-z]+$/.test(word)) return [word]
  if (locale === 'pt') {
    const base = word
      .replace(/(?:oes|aes)$/, 'ao')
      .replace(/([rz])es$/, '$1')
      .replace(/([aeou])is$/, '$1l')
      .replace(/s$/, '')
    const stem = word.replace(PT_VERB_ENDINGS, '')
    return stem.length >= 3 && stem !== word ? [word, base, `verb:${stem}`] : [word, base]
  }
  const base = singular(word)
  if (base.endsWith('ation')) return [word, base, `${base.slice(0, -3)}e`]
  const stem = base.replace(/(ing|ed)$/, '')
  if (stem !== base && stem.length >= 3) return [word, base, stem, `${stem}e`, stem.replace(/([^aeiou])\1$/, '$1')]
  return [word, base, word.replace(/(?<!s)s$/, '')]
}

/** Checks taught words and their inflections. Numbers retain their sign, decimal or grouping marks and percent sign. */
export function onlyTaughtWords(text: string, facts: Fact[], context: string, curious = false, locale: Locale = 'pt'): boolean {
  const taughtWords = new Set(tokens(`${facts.map((f) => f.text).join(' ')} ${context}`).flatMap((w) => wordForms(w, locale)))
  const free = freeWords(locale)
  const curiousWords = locale === 'pt' ? CURIOUS_WORDS : CURIOUS_WORDS_EN
  return tokens(text).every((w) => {
    if (/^[+-]?\d/.test(w)) return taughtWords.has(w)
    return /^[a-z][a-z0-9]*$/.test(w) && (free.has(w) || (curious && curiousWords.has(w)) || wordForms(w, locale).some((form) => taughtWords.has(form)))
  })
}
