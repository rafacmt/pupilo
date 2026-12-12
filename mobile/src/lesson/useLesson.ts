import { type PupilEvent, stepEvent } from '@pupilo/lib/core/events'
import { linesFor } from '@pupilo/lib/core/lines'
import type { Step } from '@pupilo/lib/core/steps'
import { PASSED } from '@pupilo/lib/levels'
import { marked, type Origin, originOf } from '@pupilo/lib/origin'
import type { ExamQuestion, Message, PupilRecord } from '@pupilo/lib/pupils'
import { withStep } from '@pupilo/lib/trail'
import { visitQuestion } from '@pupilo/lib/visit'
import * as Speech from 'expo-speech'
import { useEffect, useRef, useState } from 'react'
import { post, stream } from '@/api'
import { feel } from '@/haptics'
import { useLocale } from '@/i18n'
import { useVoice, useWrite } from '@/store'
import { asQuestion, finishedExam, type Graded, newRound, openingMessage, QUESTIONS, retriedRecord, stoppedMessage, visitedRecord } from './exam'
import { askedRecord, cleanMessage, ownWordsOf, ownWordsRecord, repliedRecord, type TurnReply, taughtFact, turnBody } from './turn'

/** The question being asked right now in an exam: its header and the trail of what the pupil did. */
export type LiveQuestion = { step: number; examiner: string; question: string; trail: string[] }

const VERDICT_MS = 1600
const NOT_SENT = { pt: 'Não deu para enviar. A mensagem voltou para o campo.', en: "Couldn't send. The message is back in the field." }

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The lesson's actions on one pupil: sending a message, asking a missed question again, and running an exam. Each
 * writes only its own fields to the pupil as it is stored now, and plays the character's events.
 */
export function useLesson(pupil: PupilRecord, play: (events: PupilEvent[]) => void) {
  const locale = useLocale()
  const write = useWrite()
  const [voice] = useVoice()
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState<LiveQuestion | null>(null)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])

  const save = (change: (p: PupilRecord) => PupilRecord) => write(pupil.id, change)
  const say = (text: string) => voice && Speech.speak(text, { language: locale === 'pt' ? 'pt-BR' : 'en-US' })
  const onStep = (step: Step) => {
    const event = stepEvent(step)
    if (event) play([event])
  }
  const grade = (sealed: string, p: PupilRecord, index: number, signal: AbortSignal, each = onStep) =>
    stream<Graded>('exam', { sealed, notebook: p.notebook, index }, locale, each, signal)

  async function run<T>(job: (signal: AbortSignal) => Promise<T>) {
    if (controller.current) return
    controller.current = new AbortController()
    setBusy(true)
    try {
      return await job(controller.current.signal)
    } finally {
      controller.current = null
      setBusy(false)
      setLive(null)
    }
  }

  /** Sends what the user wrote. Returns the text to put back in the field when it could not be sent. */
  async function send(draft: string, pasted: number, doubt: ExamQuestion | null): Promise<string> {
    const message = cleanMessage(draft)
    if (!message) return ''
    const how: Origin = originOf(pasted, false)
    const teacher: Message = { from: 'me', text: message }
    const asked = askedRecord(pupil, teacher)
    const own = ownWordsRecord(pupil, asked, message, pasted, locale)
    if (own) {
      save(() => own)
      play(['message.unclear'])
      say(linesFor(locale).OWN_WORDS)
      return ''
    }
    save(() => asked)
    play(['turn.waiting'])
    const result = await run(async (signal) => {
      try {
        const reply = await stream<TurnReply>(
          'turn',
          turnBody(pupil, message, Boolean(doubt && pupil.sealed)),
          locale,
          (step) => {
            if (step.kind === 'noted' && step.added.length) {
              save((p) => ({ ...p, notebook: marked(p.notebook, step.notebook, step.added, how) }))
              play(['fact.added'])
              feel(['fact.added'])
            } else onStep(step)
          },
          signal,
        )
        const next = repliedRecord(pupil, asked, teacher, reply, how, ownWordsOf(pupil) !== null, locale)
        save((p) => ({ ...next, name: p.name, archived: p.archived }))
        play(reply.events)
        say(reply.lines.map((l) => l.text).join(' '))
        // As on the web: a visit follows only a turn that taught a fact, and never while a doubt is being explained.
        const index = taughtFact(reply) && !doubt ? visitQuestion(next, next.taughtTurns ?? 0) : null
        if (index !== null && next.sealed) {
          try {
            const graded = await grade(next.sealed, next, index, signal)
            save((p) => visitedRecord(p, index, graded, locale))
          } catch {
            // The turn is saved; a visit that could not come is only skipped.
          }
        }
        return ''
      } catch {
        if (signal.aborted) return ''
        save((p) => {
          const last = p.chat.at(-1)
          const chat = last?.from === 'me' && last.text === message ? p.chat.slice(0, -1) : p.chat
          return { ...p, unsent: { text: message, pasted, spoken: false }, chat: [...chat, { from: 'system', text: NOT_SENT[locale] }] }
        })
        play(['request.failed', 'rest'])
        return message
      }
    })
    return result ?? message
  }

  /** Asks a missed exam question again, after the user explained it. */
  function retry(open: ExamQuestion) {
    if (!pupil.sealed) return
    const sealed = pupil.sealed
    return run(async (signal) => {
      try {
        const graded = await grade(sealed, pupil, open.index, signal)
        save((p) => retriedRecord(p, open, graded, locale))
        play([graded.right ? 'question.answered' : 'question.unknown'])
      } catch {
        if (!signal.aborted) play(['request.failed', 'rest'])
      }
    })
  }

  /** Runs the exam, one question at a time: `fresh` starts a new round instead of repeating the last one. */
  function exam(predicted: number | undefined, fresh: boolean) {
    const start = fresh ? { ...pupil, ...newRound(pupil) } : pupil
    return run(async (signal) => {
      play(['exam.started'])
      save((p) => ({ ...p, ...(fresh ? newRound(p) : {}), chat: [...p.chat, openingMessage(start, locale)] }))
      try {
        const key =
          start.sealed ??
          (await post<{ sealed: string }>('answer-key', { topic: start.topic, round: start.round ?? 1, previous: start.previous ?? [] }, locale, signal)).sealed
        save((p) => ({ ...p, sealed: key }))
        const asked: ExamQuestion[] = []
        for (let index = 0; index < QUESTIONS; index++) {
          let current: LiveQuestion = { step: index + 1, examiner: '', question: '', trail: [] }
          setLive(current)
          const graded = await grade(key, start, index, signal, (step) => {
            current =
              step.kind === 'asked'
                ? { ...current, examiner: step.examiner, question: step.question }
                : { ...current, trail: withStep(current.trail, step, locale) }
            setLive(current)
            onStep(step)
          })
          const question = asQuestion(graded, index, locale)
          asked.push(question)
          play([graded.right ? 'exam.answer.right' : 'exam.answer.wrong'])
          save((p) => ({ ...p, score: asked.filter((q) => q.right).length, chat: [...p.chat, { from: 'question', question }] }))
          setLive(null)
          await pause(VERDICT_MS)
          signal.throwIfAborted()
        }
        save((p) => finishedExam(p, start, asked, locale, predicted))
        play([asked.filter((q) => q.right).length >= PASSED ? 'exam.passed' : 'exam.failed'])
      } catch {
        if (signal.aborted) return
        save((p) => ({ ...p, chat: [...p.chat, stoppedMessage(locale)] }))
        play(['request.failed', 'rest'])
      }
    })
  }

  return { busy, live, send, retry, exam, stop: () => controller.current?.abort() }
}
