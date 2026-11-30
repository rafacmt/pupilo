// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { post, stream } from '../../lib/api'
import { DONT_KNOW } from '../../lib/core/lines'
import { newPupil, type PupilRecord } from '../../lib/pupils'
import type { PupilHandle } from '../pupil/Pupil'
import { examAnswer, QUESTIONS, useExam } from './useExam'

vi.mock('../../lib/api', () => ({ post: vi.fn(), stream: vi.fn() }))
const posted = vi.mocked(post)
const streamed = vi.mocked(stream)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

type Answer = { marked: number[]; answer: string; right: boolean }
const right = (fact: number): Answer => ({ marked: [fact], answer: `Resposta ${fact}.`, right: true })

/** Answers question `index` of the exam route with `answers[index]`, after the examiner's step. */
const examOf = (answers: Answer[]) =>
  streamed.mockImplementation(async (_route, body, onStep) => {
    const { index } = body as { index: number }
    onStep({ kind: 'asked', examiner: 'Seu Porquê', question: `Pergunta ${index}?` })
    return { examiner: 'Seu Porquê', question: `Pergunta ${index}?`, alternatives: [], ...answers[index] }
  })

/** Runs a whole exam, moving on after each verdict, and returns every record saved and what `run` resolved. */
async function sit(pupil: PupilRecord) {
  const saved: PupilRecord[] = []
  const play = vi.fn()
  const character = { current: { play } as unknown as PupilHandle }
  const { result } = renderHook(() => useExam((next) => saved.push(next), character))
  let outcome: Promise<boolean> | undefined
  act(() => {
    outcome = result.current.run(pupil)
  })
  for (let index = 0; index < QUESTIONS; index++) {
    await waitFor(() => expect(saved).toHaveLength(index + 2))
    act(() => result.current.advance())
  }
  const failed = await outcome
  await waitFor(() => expect(result.current.running).toBe(false))
  return { saved, failed, play, result }
}

const pupil = (): PupilRecord => ({ ...newPupil('p1', 'Tico', 'Fases da Lua', 'orange'), sealed: 'sealed-key' })

it('drops the request for an explanation from "não sei" in the exam', () => {
  expect(examAnswer(DONT_KNOW)).toBe('Isso eu ainda não sei.')
  expect(examAnswer('A Lua reflete a luz do Sol.')).toBe('A Lua reflete a luz do Sol.')
})

it('saves the record after every question and closes the exam with its score and doubts', async () => {
  examOf([right(1), right(2), { marked: [3], answer: 'Resposta 3.', right: false }, right(1), { marked: [], answer: DONT_KNOW, right: false }, right(4)])
  const { saved, failed, play } = await sit(pupil())

  expect(saved).toHaveLength(QUESTIONS + 2)
  expect(saved.slice(1, 7).map((record) => record.score)).toEqual([1, 2, 2, 3, 3, 4])
  expect(failed).toBe(true)

  const last = saved[saved.length - 1]
  expect(last).toMatchObject({ score: 4, scores: [4], examRounds: [1], invited: false, doubts: ['Pergunta 2?', 'Pergunta 4?'] })
  expect(last.failed?.map((question) => question.index)).toEqual([2, 4])
  expect(last.failed?.[1].answer).toBe('Isso eu ainda não sei.')
  expect(last.chat.slice(-3)).toEqual([
    {
      from: 'result',
      results: [true, true, false, true, false, true],
      known: ['Pergunta 0?', 'Pergunta 1?', 'Pergunta 3?', 'Pergunta 5?'],
      rejected: ['Pergunta 2?'],
      unknown: ['Pergunta 4?'],
    },
    { from: 'system', text: '4 de 6 · 4 fatos usados · 2 dúvidas novas' },
    { from: 'pupil', text: 'Terminei. Voltei com 2 dúvidas. Me explica?' },
  ])
  expect(play).toHaveBeenCalledWith(['exam.started'])
  expect(play).toHaveBeenLastCalledWith(['exam.failed'])
})

it('invites a new round after an exam with every answer right, and adds to the scores of earlier rounds', async () => {
  examOf(Array.from({ length: QUESTIONS }, () => right(1)))
  const { saved, failed, play } = await sit({ ...pupil(), round: 2, scores: [3], examRounds: [1] })

  const last = saved[saved.length - 1]
  expect(failed).toBe(false)
  expect(last).toMatchObject({ score: 6, scores: [3, 6], examRounds: [1, 2], invited: true, doubts: [], failed: [] })
  expect(last.chat.slice(-2)).toEqual([
    { from: 'system', text: '6 de 6 · 1 fato usado · 0 dúvidas novas' },
    { from: 'pupil', text: 'Terminei. Respondi tudo o que perguntaram.' },
  ])
  expect(play).toHaveBeenLastCalledWith(['exam.passed'])
})

it('invites a new round with one answer missing', async () => {
  examOf([{ marked: [], answer: DONT_KNOW, right: false }, ...Array.from({ length: QUESTIONS - 1 }, () => right(1))])
  const { saved, failed } = await sit(pupil())

  const last = saved[saved.length - 1]
  expect(failed).toBe(true)
  expect(last).toMatchObject({ score: 5, invited: true, doubts: ['Pergunta 0?'] })
  expect(last.chat[last.chat.length - 1]).toEqual({ from: 'pupil', text: 'Terminei. Só uma ficou faltando. Me explica?' })
})

it('shows the verdict of each answer and waits for the user before the next question', async () => {
  examOf(Array.from({ length: QUESTIONS }, () => right(1)))
  const saved: PupilRecord[] = []
  const { result } = renderHook(() => useExam((next) => saved.push(next), { current: null }))
  act(() => {
    result.current.run(pupil())
  })
  await waitFor(() => expect(result.current.verdict).toEqual({ right: true, last: false }))
  expect(result.current.running).toBe(true)
  expect(streamed).toHaveBeenCalledTimes(1)
})

it('asks for a sealed exam when the pupil has none and keeps it in the record', async () => {
  posted.mockResolvedValue({ sealed: 'new-key' })
  examOf(Array.from({ length: QUESTIONS }, () => right(1)))
  const { saved } = await sit({ ...pupil(), sealed: null, previous: ['old-key'] })

  expect(posted).toHaveBeenCalledWith('answer-key', { topic: 'Fases da Lua', round: 1, previous: ['old-key'] })
  expect(saved[saved.length - 1].sealed).toBe('new-key')
  expect(streamed.mock.calls[0][1]).toMatchObject({ sealed: 'new-key', index: 0 })
})

it('keeps the pupil as it was and says the examiners are late when a route fails', async () => {
  posted.mockRejectedValue(new Error('answer-key'))
  const saved: PupilRecord[] = []
  const play = vi.fn()
  const { result } = renderHook(() => useExam((next) => saved.push(next), { current: { play } as unknown as PupilHandle }))
  let failed: boolean | undefined
  await act(async () => {
    failed = await result.current.run({ ...pupil(), sealed: null })
  })

  expect(failed).toBe(false)
  const last = saved[saved.length - 1]
  expect(last.chat[last.chat.length - 1]).toEqual({ from: 'system', text: 'Os especialistas se atrasaram. Tente de novo daqui a pouco.' })
  expect(last).toMatchObject({ score: null, sealed: null, doubts: [] })
  expect(play).toHaveBeenLastCalledWith(['request.failed'])
  expect(result.current).toMatchObject({ running: false, live: null, verdict: null })
})
