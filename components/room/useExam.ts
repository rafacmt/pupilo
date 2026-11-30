'use client'

import { type RefObject, useState } from 'react'
import { post, stream } from '../../lib/api'
import { stepEvent } from '../../lib/core/events'
import { DONT_KNOW } from '../../lib/core/lines'
import { PASSED } from '../../lib/levels'
import { type Attempt, authorOf, type ExamQuestion, localDay, type PupilRecord } from '../../lib/pupils'
import { withStep } from '../../lib/trail'
import { summarise } from '../insights/summary'
import type { PupilHandle } from '../pupil/Pupil'

type Graded = Omit<ExamQuestion, 'index' | 'learned'>
/** The question being asked right now: its header and trail while the pupil works, then the options it scans. */
export type LiveQuestion = { step: number; examiner: string; question: string; trail: string[]; graded?: Graded; scanning?: number }

export const QUESTIONS = 6
const SCAN_MS = 320
/** How long the verdict of a question stays before the exam moves on by itself. */
const VERDICT_MS = 1600

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** In the exam the user cannot answer, so "não sei" drops its request for an explanation. */
export const examAnswer = (answer: string) => (answer === DONT_KNOW ? 'Isso eu ainda não sei.' : answer)

/** Grades one question of the sealed exam through the streamed route, reporting each step. */
export const askOne = (sealed: string, pupil: PupilRecord, index: number, onTrail: (step: Parameters<typeof withStep>[1]) => void) =>
  stream<Graded>('exam', { sealed, notebook: pupil.notebook, index }, onTrail)

/** The pupil's last line, by how the exam went. It talks about its answers, never about what was taught being right. */
const endLine = (failed: number) =>
  failed === 0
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
export function useExam(save: (next: PupilRecord) => void, character: RefObject<PupilHandle | null>) {
  const [running, setRunning] = useState(false)
  const [live, setLive] = useState<LiveQuestion | null>(null)

  async function run(pupil: PupilRecord, predicted?: number) {
    setRunning(true)
    character.current?.play(['exam.started'])
    const round = pupil.round ?? 1
    const review = isReview(pupil)
    let record: PupilRecord = {
      ...pupil,
      chat: [
        ...pupil.chat,
        {
          from: 'system',
          text: review
            ? `Repetição da rodada ${round} · as mesmas 6 perguntas`
            : `A prova começou. Os especialistas perguntam e ${pupil.name} responde só com o que está no caderno.`,
        },
      ],
    }
    save(record)
    try {
      const sealed =
        record.sealed ?? (await post<{ sealed: string }>('answer-key', { topic: pupil.topic, round: pupil.round ?? 1, previous: pupil.previous ?? [] })).sealed
      record = { ...record, sealed }
      const asked: ExamQuestion[] = []
      for (let index = 0; index < QUESTIONS; index++) {
        let current: LiveQuestion = { step: index + 1, examiner: '', question: '', trail: [] }
        setLive(current)
        const graded = await askOne(sealed, record, index, (step) => {
          current =
            step.kind === 'asked' ? { ...current, examiner: step.examiner, question: step.question } : { ...current, trail: withStep(current.trail, step) }
          setLive(current)
          const event = stepEvent(step)
          if (event) character.current?.play([event])
        })
        const last = graded.marked.length
          ? Math.max(...graded.marked.map((n) => graded.alternatives.findIndex((a) => a.fact === n)))
          : graded.alternatives.length
        for (let scanning = 0; scanning <= last && graded.alternatives.length; scanning++) {
          setLive({ ...current, graded, scanning })
          await wait(SCAN_MS)
        }
        const question: ExamQuestion = { ...graded, index, answer: examAnswer(graded.answer) }
        asked.push(question)
        character.current?.play([graded.right ? 'exam.answer.right' : 'exam.answer.wrong'])
        record = { ...record, score: asked.filter((q) => q.right).length, chat: [...record.chat, { from: 'question', question }] }
        setLive(null)
        save(record)
        await wait(VERDICT_MS)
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
      record = {
        ...record,
        score,
        attempts: [...attemptsOf(pupil), attempt],
        invited: true,
        failed,
        doubts: failed.map((q) => q.question),
        chat: [
          ...record.chat,
          {
            from: 'result',
            results: asked.map((q) => q.right),
            known: asked.filter((q) => q.right).map((q) => q.question),
            rejected: failed.filter((q) => q.marked.length).map((q) => q.question),
            unknown: failed.filter((q) => !q.marked.length).map((q) => q.question),
            ...(predicted === undefined ? {} : { predicted }),
            said: endLine(failed.length),
          },
        ],
      }
      save(record)
      character.current?.play([score >= PASSED ? 'exam.passed' : 'exam.failed'])
      return failed.length > 0
    } catch {
      save({
        ...record,
        chat: [...record.chat, { from: 'system', text: 'Os especialistas se atrasaram. As respostas que já saíram continuam salvas.' }],
      })
      character.current?.play(['request.failed', 'rest'])
      return false
    } finally {
      setLive(null)
      setRunning(false)
    }
  }

  return { running, live, run }
}
