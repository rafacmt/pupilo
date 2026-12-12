import { randomBytes } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { answerOne, generateAnswerKey } from '../../../lib/core/exam'
import { teach } from '../../../lib/core/turn'
import { POST as studentTurn } from '../turn/route'
import { POST } from './route'

vi.mock('../../../lib/core/exam', async (original) => ({
  ...(await original<typeof import('../../../lib/core/exam')>()),
  answerOne: vi.fn(),
  generateAnswerKey: vi.fn(),
}))
vi.mock('../../../lib/core/turn', () => ({ teach: vi.fn() }))

const rpc = (body: object, ip = '10.10.0.1') =>
  POST(
    new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': '2025-06-18',
        'x-forwarded-for': ip,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, ...body }),
    }),
  )

const call = async (name: string, args: object, ip?: string) => {
  const text = await (await rpc({ method: 'tools/call', params: { name, arguments: args } }, ip)).text()
  return JSON.parse(text.split('data: ')[1]).result
}

const lesson = { topic: 'Lua', message: 'A Lua tem crateras.', notebook: [] }
const question = { id: 1, examiner: 'Seu Porquê', question: 'Por que a Lua brilha?', criterion: 'Porque reflete a luz do Sol.' }

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('ANSWER_KEY_SECRET', randomBytes(32).toString('hex'))
})

afterEach(() => vi.unstubAllEnvs())

describe('MCP server', () => {
  it('lists the three tools', async () => {
    const text = await (await rpc({ method: 'tools/list' })).text()
    const names = JSON.parse(text.split('data: ')[1]).result.tools.map((t: { name: string }) => t.name)
    expect(names).toEqual(['teach', 'seal_exam', 'ask_exam_question'])
  })

  it('dispatches teaching with the shared validation and MCP defaults', async () => {
    const fact = { n: 1, text: lesson.message }
    vi.mocked(teach).mockResolvedValue({
      notebook: [fact],
      added: [1],
      removed: false,
      move: 'repeat',
      verdict: null,
      lines: [],
    })
    const reply = await call('teach', { ...lesson, message: ` ${lesson.message} ` })
    expect(teach).toHaveBeenCalledWith('Lua', [], lesson.message, '', 0, 'curious', null, [], false, 'pt')
    expect(reply.isError).toBe(false)
    expect(JSON.parse(reply.content[0].text)).toMatchObject({ notebook: [fact], added: [1] })
  })

  it.each([{ turn: 100_001 }, { message: 'Primeira linha\nSegunda linha' }])('rejects invalid teaching arguments: %j', async (args) => {
    const reply = await call('teach', { ...lesson, ...args })
    expect(reply.isError).toBe(true)
    expect(JSON.parse(reply.content[0].text)).toEqual({ error: 'Pedido inválido.' })
    expect(teach).not.toHaveBeenCalled()
  })

  it('passes the structured guess back to the lesson action', async () => {
    const pending = { text: lesson.message, from: [1] }
    const notebook = [{ n: 1, text: 'Há crateras na superfície lunar.' }]
    vi.mocked(teach).mockResolvedValue({ notebook, added: [], removed: false, move: 'repeat', verdict: 'yes', lines: [] })
    expect((await call('teach', { ...lesson, notebook, message: 'Sim!', pending })).isError).toBe(false)
    expect(teach).toHaveBeenCalledWith('Lua', notebook, 'Sim!', '', 0, 'curious', pending, [], false, 'pt')
  })

  it('returns only the sealed key and public grade fields', async () => {
    vi.stubEnv('ESCOLA_RECEIPT_SECRET', randomBytes(32).toString('hex'))
    vi.mocked(generateAnswerKey).mockResolvedValue({ topic: 'Lua', questions: [question] })
    vi.mocked(answerOne).mockResolvedValue({ question, answer: 'Não sei.', right: false, marked: [], candidates: [] })
    const keyReply = await call('seal_exam', { topic: 'Lua', round: 2 })
    expect(generateAnswerKey).toHaveBeenCalledWith('Lua', [], 'pt')
    expect(keyReply.isError).toBe(false)
    expect(keyReply.content[0].text).not.toContain(question.criterion)
    const key = JSON.parse(keyReply.content[0].text)
    expect(key).toEqual({ sealed: expect.any(String) })

    const grade = await call('ask_exam_question', { ...key, notebook: [], index: 0, escola: { pupil: crypto.randomUUID(), round: 1 } })
    expect(answerOne).toHaveBeenCalledWith({ topic: 'Lua', questions: [question] }, [], 0, 'pt')
    expect(grade.isError).toBe(false)
    expect(JSON.parse(grade.content[0].text)).toEqual({
      examiner: question.examiner,
      question: question.question,
      answer: 'Não sei.',
      right: false,
      marked: [],
      alternatives: [],
    })
  })

  it('shares a quota with the student route and keys it on the original client', async () => {
    const ip = '10.10.0.2'
    for (let i = 0; i < 119; i++) {
      const response = await studentTurn(new Request('http://localhost/api/turn', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: '{}' }))
      expect(response.status).toBe(400)
    }
    const seal = { topic: 'Lua', round: 2 }
    vi.mocked(generateAnswerKey).mockResolvedValue({ topic: 'Lua', questions: [question] })
    expect((await call('seal_exam', seal, `${ip}, 10.10.0.3`)).isError).toBe(false)
    const limited = await call('seal_exam', seal, ip)
    expect(limited.isError).toBe(true)
    expect(JSON.parse(limited.content[0].text)).toEqual({ error: 'Muitos pedidos. Espere um minuto.' })
    expect(generateAnswerKey).toHaveBeenCalledTimes(1)
    expect((await call('seal_exam', seal, '10.10.0.3')).isError).toBe(false)
  })

  it('returns fixed errors without passing through details from the action', async () => {
    vi.mocked(teach).mockRejectedValue(new Error(question.criterion))
    const reply = await call('teach', lesson)
    expect(reply.isError).toBe(true)
    expect(JSON.parse(reply.content[0].text)).toEqual({ error: 'Não deu certo agora. Tente de novo.' })

    const invalidSeal = await call('ask_exam_question', { sealed: 'invalid', notebook: [], index: 0 })
    expect(invalidSeal.isError).toBe(true)
    expect(JSON.parse(invalidSeal.content[0].text)).toEqual({ error: 'Pedido inválido.' })
    expect(answerOne).not.toHaveBeenCalled()
  })

  it('rejects a streamed oversized body without waiting for the rest or trusting Content-Length', async () => {
    const cancel = vi.fn()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(128 * 1024))
        controller.enqueue(new Uint8Array(1))
      },
      cancel,
    })
    const request = new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '1' },
      body,
      duplex: 'half',
    } as RequestInit)
    const response = await POST(request)
    expect(response.status).toBe(413)
    expect(cancel).toHaveBeenCalledOnce()
    expect(teach).not.toHaveBeenCalled()
  })
})
