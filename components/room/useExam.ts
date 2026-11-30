'use client'

import { type RefObject, useRef, useState } from 'react'
import { post, stream } from '../../lib/api'
import { stepEvent } from '../../lib/core/events'
import { DONT_KNOW } from '../../lib/core/lines'
import type { ExamQuestion, PupilRecord } from '../../lib/pupils'
import { withStep } from '../../lib/trail'
import type { PupilHandle } from '../pupil/Pupil'

type Graded = Omit<ExamQuestion, 'index' | 'learned'>
/** The question being asked right now: its header and trail while the pupil works, then the options it scans. */
export type LiveQuestion = { step: number; examiner: string; question: string; trail: string[]; graded?: Graded; scanning?: number }

export const QUESTIONS = 6
export const PASS = 5
const SCAN_MS = 320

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

const factCount = (n: number) => (n === 1 ? '1 fato usado' : `${n} fatos usados`)
const doubtCount = (n: number) => (n === 1 ? '1 dúvida nova' : `${n} dúvidas novas`)

/** The answer just graded, waiting at the bottom of the room for the user to move on. */
export type Verdict = { right: boolean; last: boolean }

/**
 * Runs an exam inside the conversation, one question at a time. Each examiner's question appears, the pupil's
 * steps run, the highlight goes over the notebook facts offered as options and stops on the ones it marked, and
 * the answer gets its verdict. The record is saved after every question, so the score tab grows as it goes.
 */
export function useExam(save: (next: PupilRecord) => void, character: RefObject<PupilHandle | null>) {
  const [running, setRunning] = useState(false)
  const [live, setLive] = useState<LiveQuestion | null>(null)
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const onward = useRef<() => void>(() => {})
  const advance = () => onward.current()

  async function run(pupil: PupilRecord) {
    setRunning(true)
    character.current?.play(['exam.started'])
    let record: PupilRecord = {
      ...pupil,
      chat: [...pupil.chat, { from: 'system', text: `A prova começou. Os especialistas perguntam e ${pupil.name} responde só com o que está no caderno.` }],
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
          const event = stepEvent(step)
          if (event) character.current?.play([event])
          current =
            step.kind === 'asked' ? { ...current, examiner: step.examiner, question: step.question } : { ...current, trail: withStep(current.trail, step) }
          setLive(current)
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
        setVerdict({ right: graded.right, last: index === QUESTIONS - 1 })
        await new Promise<void>((done) => {
          onward.current = done
        })
        setVerdict(null)
      }
      const failed = asked.filter((q) => !q.right)
      const score = QUESTIONS - failed.length
      record = {
        ...record,
        score,
        scores: [...(record.scores ?? []), score],
        examRounds: [...(record.examRounds ?? []), record.round ?? 1],
        invited: score >= PASS,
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
          },
          { from: 'system', text: `${score} de ${QUESTIONS} · ${factCount(new Set(asked.flatMap((q) => q.marked)).size)} · ${doubtCount(failed.length)}` },
          { from: 'pupil', text: endLine(failed.length) },
        ],
      }
      save(record)
      character.current?.play([score >= PASS ? 'exam.passed' : 'exam.failed'])
      return failed.length > 0
    } catch {
      save({ ...record, chat: [...record.chat, { from: 'system', text: 'Os especialistas se atrasaram. Tente de novo daqui a pouco.' }] })
      character.current?.play(['request.failed'])
      return false
    } finally {
      setLive(null)
      setVerdict(null)
      setRunning(false)
    }
  }

  return { running, live, verdict, advance, run }
}
