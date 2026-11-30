import type { Turn } from './turn'

/** The events the pupil character reacts to. The list and the reactions are in docs/pupil-character.md. */
export type PupilEvent =
  | 'pupil.arrived'
  | 'turn.waiting'
  | 'fact.added'
  | 'fact.removed'
  | 'fact.conflict'
  | 'message.unclear'
  | 'question.asked'
  | 'question.answered'
  | 'question.unknown'
  | 'guess.proposed'
  | 'guess.confirmed'
  | 'guess.rejected'
  | 'exam.started'
  | 'exam.answer.right'
  | 'exam.answer.wrong'
  | 'exam.passed'
  | 'exam.failed'
  | 'request.failed'
  | 'hover.start'
  | 'hover.about'
  | 'hover.preferences'
  | 'hover.privacy'
  | 'rest'

/** The events for one turn, in the order the character should show them: what happened to the notebook first, then the reply. */
export function turnEvents(turn: Turn): PupilEvent[] {
  const events: PupilEvent[] = []
  if (turn.conflict) events.push('fact.conflict')
  else if (turn.verdict === 'yes') events.push('guess.confirmed')
  else if (turn.verdict === 'no') events.push('guess.rejected')
  else if (turn.added.length) events.push('fact.added')
  else if (turn.removed) events.push('fact.removed')
  else if (turn.move === 'unclear') events.push('message.unclear')
  if (turn.lines.some((l) => l.guess)) events.push('guess.proposed')
  else if (turn.move === null) events.push(turn.lines.some((l) => l.fact != null) ? 'question.answered' : 'question.unknown')
  else if (turn.move !== 'unclear' && turn.lines.at(-1)?.text.trim().endsWith('?')) events.push('question.asked')
  return events
}
