import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CHAT, DONT_KNOW } from './lines'
import { ask } from './model'
import { answer, respond } from './reply'

vi.mock('./model', () => ({ ask: vi.fn() }))
const model = vi.mocked(ask)
beforeEach(() => model.mockReset())

const facts = [{ n: 1, text: 'A Lua reflete a luz do Sol.' }]
const lesson = { notebook: facts, added: [1], removed: false, conflict: null, kind: 'lesson' as const }

describe('respond', () => {
  it('answers chat with a fixed line and no model call', async () => {
    expect(await respond(facts, { ...lesson, added: [], kind: 'chat' }, 'chat', 'oi')).toEqual([{ text: CHAT, fact: null }])
    expect(model).not.toHaveBeenCalled()
  })

  it('falls back to the fact itself when nothing the model wrote passes', async () => {
    model.mockResolvedValueOnce({ frases: [{ texto: 'A Lua tem crateras.', fato: null }] })
    const lines = await respond(facts, lesson, 'repeat', 'A Lua reflete a luz do Sol.')
    expect(lines.map((l) => l.text)).toEqual(['Ah, entendi!', 'A Lua reflete a luz do Sol.'])
  })
})

describe('answer', () => {
  it('says it does not know with an empty notebook', async () => {
    expect(await answer([], 'O que é a Lua?')).toEqual([{ text: DONT_KNOW, fact: null }])
    expect(model).not.toHaveBeenCalled()
  })

  it('answers with a supported fact and drops a leading yes or no', async () => {
    model.mockResolvedValueOnce({ frases: [{ texto: 'Sim, a Lua reflete a luz do Sol.', fato: 1 }] }).mockResolvedValueOnce({ apoiadas: [true] })
    expect(await answer(facts, 'A Lua reflete luz?')).toEqual([{ text: 'A Lua reflete a luz do Sol.', fact: 1 }])
  })

  it('says it does not know when neither a fact nor a guess answers', async () => {
    model.mockResolvedValueOnce({ frases: [] }).mockResolvedValueOnce({ fatos: [], palpite: null })
    expect(await answer(facts, 'O que é inflação?')).toEqual([{ text: DONT_KNOW, fact: null }])
  })
})
