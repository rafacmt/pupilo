import type { ExamQuestion, Message } from '../../lib/pupils'

type Result = Extract<Message, { from: 'result' }>

/**
 * Whether a line is the system line `useExam` writes when an exam starts or stops, by its fixed opening words in either
 * language, so records saved before the room showed an exam's status are read too.
 */
export function examLine(m: Message): 'started' | 'stopped' | undefined {
  if (m.from !== 'system') return undefined
  if (/^(A prova começou|The exam has started|Repetição da rodada|Review of round)/.test(m.text)) return 'started'
  if (/^(A prova parou no meio|The exam stopped halfway)/.test(m.text)) return 'stopped'
}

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
