import { summarise } from '@pupilo/components/insights/summary'
import { examinerName } from '@pupilo/lib/core/examiners'
import { linesFor } from '@pupilo/lib/core/lines'
import type { Locale } from '@pupilo/lib/core/locale'
import { type Attempt, authorOf, type ExamQuestion, localDay, type Message, type PupilRecord, QUESTIONS } from '@pupilo/lib/pupils'

// The exam's records, from components/room/useExam.ts and Room.tsx on the web, as pure functions.

// useExam.ts itself is not imported: it reaches the browser's storage through lib/i18n.
export { QUESTIONS }

/** A question as the exam route grades it, before the app gives it its place in the exam. */
export type Graded = Omit<ExamQuestion, 'index' | 'learned'>

const TEXT = {
  pt: {
    opening: (name: string) => `A prova começou. Os especialistas perguntam e ${name} responde só com o que está no caderno.`,
    review: (round: number) => `Repetição da rodada ${round} · as mesmas 6 perguntas`,
    stopped: 'A prova parou no meio. As respostas que já saíram continuam salvas.',
    visit: (examiner: string) => `Visita · ${examiner} passou para perguntar. Sem nota.`,
    again: (examiner: string) => `Dúvida anterior · ${examiner} perguntou de novo`,
    learned: 'Agora eu soube responder. Obrigado por me ensinar!',
    notYet: 'Ainda não sei responder isso. Me explica de outro jeito?',
  },
  en: {
    opening: (name: string) => `The exam has started. The experts ask and ${name} answers only with what is in the notebook.`,
    review: (round: number) => `Review of round ${round} · the same 6 questions`,
    stopped: 'The exam stopped halfway. The answers already given are still saved.',
    visit: (examiner: string) => `Visit · ${examiner} stopped by to ask. Not graded.`,
    again: (examiner: string) => `Earlier question · ${examiner} asked again`,
    learned: 'Now I could answer. Thanks for teaching me!',
    notYet: "I still can't answer that. Can you explain it another way?",
  },
}

/** The pupil's last line, by how the exam went. It talks about its answers, never about what was taught being right. */
const endLine = (failed: number, locale: Locale) =>
  locale === 'en'
    ? failed === 0
      ? 'Done. I answered everything they asked.'
      : failed === 1
        ? 'Done. Just one was missing. Can you explain it to me?'
        : failed <= 3
          ? `Done. I came back with ${failed} questions. Can you explain them to me?`
          : `Phew, done. I came back with ${failed} questions, but now I know what to ask. Will you help me?`
    : failed === 0
      ? 'Terminei. Respondi tudo o que perguntaram.'
      : failed === 1
        ? 'Terminei. Só uma ficou faltando. Me explica?'
        : failed <= 3
          ? `Terminei. Voltei com ${failed} dúvidas. Me explica?`
          : `Ufa, terminei. Voltei com ${failed} dúvidas, mas agora sei o que perguntar. Me ajuda?`

/** The exams `pupil` has taken, in the record's own form, with older records' history carried over. */
const attemptsOf = (pupil: PupilRecord): Attempt[] => pupil.attempts ?? summarise([pupil]).pupils[0].history.map((a) => ({ ...a, round: a.round ?? 1 }))

/** In the exam the user cannot answer, so "não sei" drops its request for an explanation. */
const examAnswer = (answer: string, locale: Locale) =>
  answer === linesFor(locale).DONT_KNOW ? (locale === 'pt' ? 'Isso eu ainda não sei.' : "I don't know that yet.") : answer

/** Whether the next exam of `pupil` asks the same questions again: its sealed exam's round was already taken. */
const isReview = (pupil: PupilRecord) => Boolean(pupil.sealed) && attemptsOf(pupil).some((a) => a.round === (pupil.round ?? 1))

/** The line that opens an exam in the conversation. */
export const openingMessage = (pupil: PupilRecord, locale: Locale): Message => ({
  from: 'system',
  text: isReview(pupil) ? TEXT[locale].review(pupil.round ?? 1) : TEXT[locale].opening(pupil.name),
})

export const stoppedMessage = (locale: Locale): Message => ({ from: 'system', text: TEXT[locale].stopped })

/** What the next exam changes on the pupil when the user starts a new round instead of repeating the last one. */
export const newRound = (pupil: PupilRecord): Partial<PupilRecord> => ({
  invited: false,
  sealed: null,
  previous: [...(pupil.previous ?? []), ...(pupil.sealed ? [pupil.sealed] : [])],
  visited: [],
  round: (pupil.round ?? 1) + 1,
})

/** A graded answer as it is kept: its place in the exam and the pupil's words, with "não sei" made final. */
export const asQuestion = (graded: Graded, index: number, locale: Locale): ExamQuestion => ({ ...graded, index, answer: examAnswer(graded.answer, locale) })

/**
 * The pupil once all six questions are graded: the score, the attempt, the open doubts and the result line. `pupil` is
 * the record as the exam started, before its key was sealed, which decides the round, whether it is a review and who
 * wrote the questions.
 */
export function finishedExam(p: PupilRecord, pupil: PupilRecord, asked: ExamQuestion[], locale: Locale, predicted?: number, day = localDay()): PupilRecord {
  const round = pupil.round ?? 1
  const failed = asked.filter((q) => !q.right)
  const score = QUESTIONS - failed.length
  const attempt: Attempt = {
    round,
    ...(isReview(pupil) ? { review: true as const } : {}),
    score,
    day,
    author: round === 1 && pupil.author ? pupil.author : authorOf(pupil.topic, round),
    ...(predicted === undefined ? {} : { predicted }),
  }
  return {
    ...p,
    score,
    attempts: [...attemptsOf(p), attempt],
    invited: true,
    failed,
    doubts: failed.map((q) => q.question),
    chat: [
      ...p.chat,
      {
        from: 'result',
        results: asked.map((q) => q.right),
        known: asked.filter((q) => q.right).map((q) => q.question),
        rejected: failed.filter((q) => q.marked.length).map((q) => q.question),
        unknown: failed.filter((q) => !q.marked.length).map((q) => q.question),
        ...(predicted === undefined ? {} : { predicted }),
        said: endLine(failed.length, locale),
      },
    ],
  }
}

/** A missed question asked again after the user explained it. The exam's score does not change. */
export function retriedRecord(pupil: PupilRecord, open: ExamQuestion, graded: Graded, locale: Locale): PupilRecord {
  const learned = graded.right
  // The index repeats in every round, so the question's own text says which one this is.
  const mark = (q: ExamQuestion) => (q.index === open.index && q.question === open.question ? { ...q, learned } : q)
  return {
    ...pupil,
    drawingQuestion: undefined,
    failed: pupil.failed?.map(mark),
    doubts: learned ? pupil.doubts.filter((q) => q !== open.question) : pupil.doubts,
    chat: [
      ...pupil.chat.map((m) => (m.from === 'question' ? { ...m, question: mark(m.question) } : m)),
      { from: 'system', text: TEXT[locale].again(examinerName(open.examiner, locale)) },
      { from: 'question', question: { ...asQuestion(graded, open.index, locale), right: false, learned } },
      { from: 'pupil', text: learned ? TEXT[locale].learned : TEXT[locale].notYet },
    ],
  }
}

/** An examiner's visit to the lesson: one open question asked with no grade, which changes no score. */
export function visitedRecord(record: PupilRecord, index: number, graded: Graded, locale: Locale): PupilRecord {
  return {
    ...record,
    drawingQuestion: undefined,
    visited: [...(record.visited ?? []), index],
    chat: [
      ...record.chat,
      { from: 'system', text: TEXT[locale].visit(examinerName(graded.examiner, locale)) },
      { from: 'question', question: { ...asQuestion(graded, index, locale), ungraded: true } },
    ],
  }
}
