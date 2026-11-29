import { INSIST, KEPT_GUESS, type Line, RETRY, THANKS, wrongGuess } from './lines'
import { chooseMove, type Move, type Temperament } from './moves'
import { note } from './note'
import { type Fact, type Guess, nextNumber, taught } from './notebook'
import { aboutMe, answer, explain, respond } from './reply'
import { report } from './steps'
import { isReaction, words } from './vocabulary'

export type Verdict = 'yes' | 'no'

/** The outcome of one user message. `move` is null when the pupil answered a question or a request. */
export type Turn = {
  notebook: Fact[]
  added: number[]
  removed: boolean
  conflict: [number, number] | null
  move: Move | null
  verdict: Verdict | null
  lines: Line[]
}

const NO = /\b(nao|errado|errada|errou|nada a ver)\b/
const YES = /^(sim|isso|certo|exato|exatamente|correto|aham|acertou|claro|verdade|(ta|esta|e) (certo|isso|verdade))\b/

/** Reads a yes or a no to the pupil's guess. A message that opens with yes is a yes even if it says "não" later. */
export function verdict(message: string): Verdict | null {
  const said = words(message).join(' ')
  if (!NO.test(said.split(' ')[0] ?? '') && YES.test(said)) return 'yes'
  return NO.test(said) ? 'no' : null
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
): Promise<Turn> {
  const facts = taught(notebook)
  const valid = pending?.from.every((n) => facts.some((f) => f.n === n)) ? pending : null
  const said = valid ? verdict(message) : null
  const kept = said === 'yes' && valid && !notebook.some((f) => f.text === valid.text) ? { n: nextNumber(notebook), ...valid } : null
  const noted = await note(topic, kept ? [...notebook, kept] : notebook, message)
  report({ kind: 'noted', added: noted.added, removed: noted.removed, conflict: !!noted.conflict, notebook: noted.notebook })
  const base = { notebook: noted.notebook, added: noted.added, removed: noted.removed, conflict: noted.conflict, verdict: said }
  if (noted.kind === 'question') return { ...base, move: null, lines: await answer(noted.notebook, message) }
  if (noted.kind === 'request') return { ...base, move: null, lines: await explain(noted.notebook, message) }
  if (noted.kind === 'self') return { ...base, move: 'self', lines: aboutMe(noted.notebook, topic, doubts, lastPupilLine) }
  if (said && !noted.added.length && !noted.removed)
    return {
      ...base,
      added: kept ? [kept.n] : [],
      move: said === 'yes' ? 'repeat' : 'unclear',
      lines: [{ text: said === 'yes' ? KEPT_GUESS : wrongGuess(valid?.from ?? []), fact: null }],
    }
  if (doubt && noted.kind === 'lesson' && noted.added.length && !noted.conflict) return { ...base, move: 'repeat', lines: [{ text: RETRY, fact: null }] }
  const confirmed = !valid && noted.kind === 'lesson' && !noted.added.length && !noted.removed && verdict(message) === 'yes'
  const insist = lastPupilLine.trim().endsWith('?') && !INSIST.some((i) => lastPupilLine.includes(i))
  const move = chooseMove(turn, confirmed ? { ...noted, kind: 'chat' } : noted, temperament, insist)
  const lines = await respond(noted.notebook, noted, move, message, lastPupilLine, turn)
  return { ...base, move, lines: said === 'no' ? [{ text: THANKS, fact: null }, ...lines.filter((l) => !isReaction(l))] : lines }
}
