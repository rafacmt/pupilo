import type { ExamQuestion, Message } from '../../lib/pupils'

type Result = Extract<Message, { from: 'result' }>

/** A line of the conversation, or a whole exam: its graded questions in order and, once it ended, its result. */
export type LogItem = { kind: 'message'; message: Message; at: number } | { kind: 'exam'; questions: ExamQuestion[]; result?: Result; at: number }

/**
 * The conversation as the room draws it: the graded questions of each exam, up to its result, become one item, and
 * so do those of the exam running now. A question asked outside an exam (a visit, or a doubt asked again) stays a
 * line of its own.
 */
export function examLog(chat: Message[], running: boolean): LogItem[] {
  const items: LogItem[] = []
  let run: { question: ExamQuestion; at: number }[] = []
  const flush = (exam: boolean, at: number, result?: Result) => {
    if (exam) items.push({ kind: 'exam', questions: run.map((r) => r.question), result, at: run[0]?.at ?? at })
    else items.push(...run.map((r) => ({ kind: 'message' as const, message: { from: 'question' as const, question: r.question }, at: r.at })))
    run = []
  }
  chat.forEach((m, at) => {
    if (m.from === 'question' && !m.question.ungraded) run.push({ question: m.question, at })
    else if (m.from === 'result') flush(true, at, m)
    else {
      if (run.length) flush(false, at)
      items.push({ kind: 'message', message: m, at })
    }
  })
  if (run.length || running) flush(running, chat.length)
  return items
}

/** Only the final bubble in a turn gets a tail. The pending reply belongs to the pupil. */
export function endsTurn(from: Message['from'], next: LogItem | undefined, busy: boolean) {
  if (from !== 'me' && from !== 'pupil') return false
  if (!next) return from === 'me' || !busy
  return next.kind !== 'message' || next.message.from !== from
}

/** Saved exam notices have no subtype. Match the fixed openings written by useExam in either language. */
export function isExamNotice(message: Message) {
  return (
    message.from === 'system' &&
    /^(A prova começou|The exam has started|Repetição da rodada|Review of round|A prova parou no meio|The exam stopped halfway)/.test(message.text)
  )
}
