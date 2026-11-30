import { type Line, linesFor } from './lines'
import type { Locale } from './locale'
import { chooseMove, type Move, type Temperament } from './moves'
import { note } from './note'
import { type Fact, type Guess, nextNumber, taught } from './notebook'
import { aboutMe, answer, explain, reaction, respond } from './reply'
import { report } from './steps'
import { isReaction, words } from './vocabulary'

export type Verdict = 'yes' | 'no'

/** The outcome of one user message. `move` is null when the pupil answered a question or a request. */
export type Turn = {
  notebook: Fact[]
  added: number[]
  removed: boolean
  move: Move | null
  verdict: Verdict | null
  lines: Line[]
}

const NO = /\b(nao|errado|errada|errou|nada a ver)\b/
const YES =
  /^(sim|isso($| (mesmo|ai|sim|certinho))|certo|exato|exatamente|correto|aham|acertou|claro|verdade|(isso )?(ta|esta|e) (certo|correto|isso|verdade))\b/

/** Reads a yes or a no to the pupil's guess. A message that opens with yes is a yes even if it says "não" later. */
const NO_EN = /\b(no|nope|not|wrong|incorrect)\b/
const YES_EN = /^(yes|yeah|yep|right|correct|exactly|sure|true|of course|(that s|that is|you re|you are) (right|correct|it|true))\b/

const BECAUSE: Record<Locale, RegExp> = {
  pt: /^(?:(?:isso(?: mesmo)?|sim|exato|exatamente) )?(?:porque|pois)\b/,
  en: /^(?:(?:yes|yeah|yep|exactly|right) )?because\b/,
}

export function verdict(message: string, locale: Locale = 'pt'): Verdict | null {
  const said = words(message).join(' ')
  const [no, yes] = locale === 'pt' ? [NO, YES] : [NO_EN, YES_EN]
  if (!no.test(said.split(' ')[0] ?? '') && yes.test(said)) return 'yes'
  return no.test(said) ? 'no' : null
}

/**
 * One teaching turn. The note step updates the notebook and classifies the message; a question or a request
 * is answered from the notebook; a yes or a no settles a pending guess; a confirmation that teaches nothing new
 * ("isso mesmo, loucura né?") is chat, not a message the pupil failed to understand; an answer to the pupil's
 * question that adds nothing gets one insistence; a question about the pupil is answered from its state; a fact
 * taught while an exam doubt is open gets a fixed line offering to try again, with no question and no model call;
 * anything else gets the pupil's move.
 */
export async function teach(
  topic: string,
  notebook: Fact[],
  message: string,
  lastPupilLine: string,
  turn: number,
  temperament: Temperament,
  pending: Guess | null = null,
  doubts: string[] = [],
  doubt = false,
  locale: Locale = 'pt',
): Promise<Turn> {
  const { INSIST, KEPT_GUESS, NOTED, RETRY, THANKS, wrongGuess } = linesFor(locale)
  const facts = taught(notebook)
  const valid = pending?.from.every((n) => facts.some((f) => f.n === n)) ? pending : null
  const said = valid ? verdict(message, locale) : null
  const kept = said === 'yes' && valid && !notebook.some((f) => f.text === valid.text) ? { n: nextNumber(notebook), ...valid } : null
  const noted = await note(topic, kept ? [...notebook, kept] : notebook, message, locale)
  report({ kind: 'noted', added: noted.added, removed: noted.removed, notebook: noted.notebook })
  const base = { notebook: noted.notebook, added: noted.added, removed: noted.removed, verdict: said }
  if (noted.kind === 'question') return { ...base, move: null, lines: await answer(noted.notebook, message, locale) }
  if (noted.kind === 'request') return { ...base, move: null, lines: await explain(noted.notebook, message, locale) }
  if (noted.kind === 'self') return { ...base, move: 'self', lines: aboutMe(noted.notebook, topic, doubts, lastPupilLine, locale) }
  if (said && !noted.added.length && !noted.removed)
    return {
      ...base,
      added: kept ? [kept.n] : [],
      move: said === 'yes' ? 'repeat' : 'unclear',
      lines: [{ text: said === 'yes' ? KEPT_GUESS : wrongGuess(valid?.from ?? []), fact: null }],
    }
  if (doubt && noted.kind === 'lesson' && noted.added.length) return { ...base, move: 'repeat', lines: [{ text: RETRY, fact: null }] }
  if (
    noted.kind === 'lesson' &&
    !valid &&
    !noted.removed &&
    noted.added.length &&
    BECAUSE[locale].test(words(message).join(' ')) &&
    noted.added.every((n) => !notebook.some((f) => f.n === n))
  )
    return { ...base, move: 'repeat', lines: [reaction(lastPupilLine, turn, locale)] }
  const confirmed = !valid && noted.kind === 'lesson' && !noted.added.length && !noted.removed && verdict(message, locale) === 'yes'
  const afterQuestion = lastPupilLine.trim().endsWith('?') && !INSIST.some((i) => lastPupilLine.includes(i))
  const move = chooseMove(turn, confirmed ? { ...noted, kind: 'chat' } : noted, temperament, afterQuestion)
  const lines = await respond(noted.notebook, noted, move, message, lastPupilLine, turn, locale)
  const receiptOnly = lines.length === 1 && NOTED.includes(lines[0].text)
  return {
    ...base,
    move: receiptOnly ? 'repeat' : move,
    lines: said === 'no' ? [{ text: THANKS, fact: null }, ...lines.filter((l) => !isReaction(l, locale))] : lines,
  }
}
