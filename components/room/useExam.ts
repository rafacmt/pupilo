'use client'

import { type RefObject, useEffect, useRef, useState } from 'react'
import { post, stream } from '../../lib/api'
import { stepEvent } from '../../lib/core/events'
import { linesFor } from '../../lib/core/lines'
import type { Locale } from '../../lib/core/locale'
import { type Recorded, recordExam } from '../../lib/escolaSync'
import { useLocale } from '../../lib/i18n'
import { PASSED } from '../../lib/levels'
import { type Attempt, authorOf, type ExamQuestion, localDay, type Message, type PupilRecord } from '../../lib/pupils'
import { play } from '../../lib/sounds'
import { withStep } from '../../lib/trail'
import { summarise } from '../insights/summary'
import type { PupilHandle } from '../pupil/Pupil'

type Graded = Omit<ExamQuestion, 'index' | 'learned'> & { receipt?: string; exam?: string }
/** The question being asked right now: its header and trail while the pupil works, then the options it scans. */
export type LiveQuestion = { step: number; examiner: string; question: string; trail: string[]; graded?: Graded; scanning?: number }

export const QUESTIONS = 6
const SCAN_MS = 320
/** How long the verdict of a question stays before the exam moves on by itself. */
const VERDICT_MS = 1600

function wait(ms: number, signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve()
    }, ms)
    signal.addEventListener('abort', stop, { once: true })
  })
}

/** In the exam the user cannot answer, so "não sei" drops its request for an explanation. */
export const examAnswer = (answer: string, locale: Locale = 'pt') =>
  answer === linesFor(locale).DONT_KNOW ? (locale === 'pt' ? 'Isso eu ainda não sei.' : "I don't know that yet.") : answer

/** Grades one question of the sealed exam through the streamed route, reporting each step. */
export const askOne = (sealed: string, pupil: PupilRecord, index: number, onTrail: (step: Parameters<typeof withStep>[1]) => void, signal?: AbortSignal) =>
  stream<Graded>(
    'exam',
    { sealed, notebook: pupil.notebook, index, ...(pupil.escola ? { escola: { pupil: pupil.escola.pupil, round: pupil.round ?? 1 } } : {}) },
    onTrail,
    signal,
  )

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

/** Whether the next exam of `pupil` asks the same questions again: its sealed exam's round was already taken. */
export const isReview = (pupil: PupilRecord) => Boolean(pupil.sealed) && attemptsOf(pupil).some((a) => a.round === (pupil.round ?? 1))

/**
 * Runs an exam inside the conversation, one question at a time. Each examiner's question appears, the pupil's
 * steps run, the highlight goes over the notebook facts offered as options and stops on the ones it marked, and
 * the answer gets its verdict, which stays a moment before the next question comes by itself. The record is saved
 * after every question, so the score tab grows as it goes.
 */
/**
 * `write` applies a change to the pupil as it is stored now, so an exam writes only its own fields (the round, the
 * sealed exam, its messages, the score and the attempt) and keeps anything saved meanwhile, such as a fact or a name.
 */
export function useExam(write: (id: string, change: (pupil: PupilRecord) => PupilRecord) => void, character: RefObject<PupilHandle | null>) {
  const [running, setRunning] = useState(false)
  const [live, setLive] = useState<LiveQuestion | null>(null)
  const locale = useLocale()
  const attempt = useRef<AbortController | null>(null)
  useEffect(() => () => attempt.current?.abort(), [])

  async function run(pupil: PupilRecord, predicted?: number) {
    if (attempt.current) return
    const controller = new AbortController()
    attempt.current = controller
    const { signal } = controller
    setRunning(true)
    character.current?.play(['exam.started'])
    const round = pupil.round ?? 1
    const review = isReview(pupil)
    const opening: Message = {
      from: 'system',
      text:
        locale === 'en'
          ? review
            ? `Review of round ${round} · the same 6 questions`
            : `The exam has started. The experts ask and ${pupil.name} answers only with what is in the notebook.`
          : review
            ? `Repetição da rodada ${round} · as mesmas 6 perguntas`
            : `A prova começou. Os especialistas perguntam e ${pupil.name} responde só com o que está no caderno.`,
    }
    const save = (change: (p: PupilRecord) => PupilRecord) => write(pupil.id, change)
    const { invited, previous, visited } = pupil
    let { sealed } = pupil
    try {
      save((p) => ({ ...p, round, invited, previous, visited, sealed, chat: [...p.chat, opening] }))
      const key = sealed ?? (await post<{ sealed: string }>('answer-key', { topic: pupil.topic, round, previous: previous ?? [] }, signal)).sealed
      signal.throwIfAborted()
      sealed = key
      save((p) => ({ ...p, sealed: key }))
      const asked: ExamQuestion[] = []
      const recorded: Recorded[] = []
      for (let index = 0; index < QUESTIONS; index++) {
        let current: LiveQuestion = { step: index + 1, examiner: '', question: '', trail: [] }
        setLive(current)
        const graded = await askOne(
          key,
          pupil,
          index,
          (step) => {
            signal.throwIfAborted()
            current =
              step.kind === 'asked'
                ? { ...current, examiner: step.examiner, question: step.question }
                : { ...current, trail: withStep(current.trail, step, locale) }
            setLive(current)
            const event = stepEvent(step)
            if (event) character.current?.play([event])
          },
          signal,
        )
        signal.throwIfAborted()
        const last = graded.marked.length
          ? Math.max(...graded.marked.map((n) => graded.alternatives.findIndex((a) => a.fact === n)))
          : graded.alternatives.length
        for (let scanning = 0; scanning <= last && graded.alternatives.length; scanning++) {
          setLive({ ...current, graded, scanning })
          await wait(SCAN_MS, signal)
        }
        const { receipt, exam, ...rest } = graded
        if (receipt)
          recorded.push({
            no: index + 1,
            question: graded.question,
            accepted: graded.right,
            abstained: !graded.right && !graded.marked.length,
            exam: exam ?? '',
            receipt,
          })
        const question: ExamQuestion = { ...rest, index, answer: examAnswer(graded.answer, locale) }
        asked.push(question)
        character.current?.play([graded.right ? 'exam.answer.right' : 'exam.answer.wrong'])
        play(graded.right ? 'right' : 'wrong')
        const score = asked.filter((q) => q.right).length
        save((p) => ({ ...p, score, chat: [...p.chat, { from: 'question', question }] }))
        setLive(null)
        await wait(VERDICT_MS, signal)
      }
      const failed = asked.filter((q) => !q.right)
      const score = QUESTIONS - failed.length
      const attempt: Attempt = {
        round,
        ...(review ? { review: true as const } : {}),
        score,
        day: localDay(),
        author: round === 1 && pupil.author ? pupil.author : authorOf(pupil.topic, round),
        ...(predicted === undefined ? {} : { predicted }),
      }
      save((p) => ({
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
      }))
      character.current?.play([score >= PASSED ? 'exam.passed' : 'exam.failed'])
      if (pupil.escola && !review && recorded.length === QUESTIONS) void recordExam(pupil.escola.pupil, round, recorded, predicted).catch(() => {})
      return failed.length > 0
    } catch {
      if (signal.aborted) return
      save((p) => ({
        ...p,
        chat: [
          ...p.chat,
          {
            from: 'system',
            text:
              locale === 'en'
                ? 'The exam stopped halfway. The answers already given are still saved.'
                : 'A prova parou no meio. As respostas que já saíram continuam salvas.',
          },
        ],
      }))
      character.current?.play(['request.failed', 'rest'])
      return false
    } finally {
      attempt.current = null
      setLive(null)
      setRunning(false)
    }
  }

  return { running, live, run }
}
