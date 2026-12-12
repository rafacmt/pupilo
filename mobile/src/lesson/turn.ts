import type { PupilEvent } from '@pupilo/lib/core/events'
import { type Line, linesFor, spoken } from '@pupilo/lib/core/lines'
import type { Locale } from '@pupilo/lib/core/locale'
import type { Box } from '@pupilo/lib/core/look'
import type { Move } from '@pupilo/lib/core/moves'
import type { Fact } from '@pupilo/lib/core/notebook'
import { isReaction } from '@pupilo/lib/core/vocabulary'
import { asksOwnWords, copiesSource, marked, type Origin } from '@pupilo/lib/origin'
import { lastPupilTurn, localDay, type Message, type PupilRecord, withDay } from '@pupilo/lib/pupils'

// The lesson's turn, from components/room/Room.tsx's `send` on the web, as pure functions the screen calls in order.
// ponytail: no drawings yet; a message never carries one, so the drawing fields of the record are left as they are.

/** What the turn route answers once its steps are done. */
export type TurnReply = { notebook: Fact[]; added: number[]; move: Move | null; lines: Line[]; events: PupilEvent[]; look: Box | null }

const NOTED = {
  pt: { noted: 'Anotado no caderno', guess: 'palpite', fact: 'fato' },
  en: { noted: 'Noted in the notebook', guess: 'guess', fact: 'fact' },
}

/** The "Anotado no caderno · fato 3" line after a turn that noted something. */
export function notedMessages(reply: Pick<TurnReply, 'added' | 'notebook'>, locale: Locale): Message[] {
  const t = NOTED[locale]
  if (!reply.added.length) return []
  const which = reply.added.map((n) => `${reply.notebook.find((f) => f.n === n)?.from ? t.guess : t.fact} ${n}`).join(', ')
  return [{ from: 'noted', text: `${t.noted} · ${which}` }]
}

/** The reply as chat lines: an opening reaction in its own bubble, then the rest. */
export function replyMessages(lines: Line[], locale: Locale): Message[] {
  const split = lines.length > 1 && isReaction(lines[0], locale)
  const parts = split ? [lines.slice(0, 1), lines.slice(1)] : [lines]
  return parts.map((part) => ({ from: 'pupil', text: spoken(part) }))
}

/** The message as the route takes it: one line, spaces collapsed. */
export const cleanMessage = (draft: string) => draft.trim().replace(/\s+/g, ' ')

/** The pupil once the user's message is on screen, before the route answers. */
export function askedRecord(pupil: PupilRecord, teacher: Message): PupilRecord {
  return { ...pupil, unsent: undefined, rewrite: undefined, chat: [...pupil.chat, teacher], ...(pupil.known === 'starting' && { offered: true }) }
}

/**
 * Whether the pupil asks for the user's own words instead of taking the message: a long paste, or the words of a saved
 * source. Then the record keeps the message as the one to rewrite and the pupil's fixed line, and no route is called.
 */
export function ownWordsRecord(pupil: PupilRecord, asked: PupilRecord, message: string, pasted: number, locale: Locale): PupilRecord | null {
  const original = pupil.rewrite && pupil.chat[pupil.rewrite.source]
  const ownWords = original?.from === 'me' ? original.text : null
  if (!asksOwnWords(message, pasted, ownWords) && !copiesSource(message, pupil.sources ?? [], ownWords)) return null
  return { ...asked, rewrite: { source: pupil.chat.length }, chat: [...asked.chat, { from: 'pupil', text: linesFor(locale).OWN_WORDS }] }
}

/** The body of a turn request. `doubt` says the user is explaining an exam question the pupil missed. */
export function turnBody(pupil: PupilRecord, message: string, doubt: boolean) {
  return {
    topic: pupil.topic,
    notebook: pupil.notebook,
    message,
    last: lastPupilTurn(pupil.chat),
    turn: pupil.turn + 1,
    temperament: pupil.temperament,
    pending: pupil.pending,
    doubts: pupil.doubts,
    doubt,
  }
}

/** Whether the turn taught a fact, not only a guess. */
export const taughtFact = (reply: Pick<TurnReply, 'added' | 'notebook'>) => reply.added.some((n) => !reply.notebook.find((f) => f.n === n)?.from)

/**
 * The pupil after the route answered: its notebook with how each new fact was taught, the pending guess, the turn
 * count and the counters the achievements read, and the conversation with the noted line and the reply.
 * `reexplained`: the message rewrote, in the user's own words, one the pupil had asked them to rewrite.
 */
export function repliedRecord(
  pupil: PupilRecord,
  asked: PupilRecord,
  teacher: Message,
  reply: TurnReply,
  how: Origin,
  reexplained: boolean,
  locale: Locale,
  day = localDay(),
): PupilRecord {
  const taught = taughtFact(reply)
  const lines = linesFor(locale)
  return {
    ...asked,
    notebook: marked(pupil.notebook, reply.notebook, reply.added, how),
    pending: reply.lines.find((l) => l.guess)?.guess ?? null,
    turn: reply.move === null || reply.move === 'chat' ? pupil.turn : pupil.turn + 1,
    corrected: (pupil.corrected ?? 0) + reply.added.filter((n) => pupil.notebook.some((f) => f.n === n && !f.from)).length,
    taughtTurns: (pupil.taughtTurns ?? 0) + (taught ? 1 : 0),
    days: taught ? withDay(pupil.days, day) : pupil.days,
    ownWords: (pupil.ownWords ?? 0) + (reexplained && taught ? 1 : 0),
    untaught: (pupil.untaught ?? 0) + (reply.move === null && reply.lines.length === 1 && reply.lines[0].text === lines.DONT_KNOW ? 1 : 0),
    sourceRead: pupil.sourceRead === 'opened' && taught ? 'taught' : pupil.sourceRead,
    chat: [...pupil.chat, teacher, ...notedMessages(reply, locale), ...replyMessages(reply.lines, locale)],
    drawingQuestion: undefined,
  }
}

/** The text the pupil had asked the user to say again in their own words, if any. */
export function ownWordsOf(pupil: PupilRecord): string | null {
  const original = pupil.rewrite && pupil.chat[pupil.rewrite.source]
  return original?.from === 'me' ? original.text : null
}
