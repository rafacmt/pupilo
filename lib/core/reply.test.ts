import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CHAT, DONT_KNOW } from './lines'
import { ask } from './model'
import { answer, explain, respond } from './reply'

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

  it('drops a cited sentence with an untaught word before the judge sees it', async () => {
    model.mockResolvedValueOnce({ frases: [{ texto: 'A Lua reflete a luz do Sol, mais ou menos um mês.', fato: 1 }] })
    const lines = await respond(facts, lesson, 'repeat', 'A Lua reflete a luz do Sol.')
    expect(lines.map((l) => l.text)).toEqual(['Ah, entendi!', 'A Lua reflete a luz do Sol.'])
    expect(model).toHaveBeenCalledTimes(1)
  })

  it('covers every new fact: one the checks cut is said as written', async () => {
    const two = [...facts, { n: 2, text: 'A Lua leva uns 29 dias para passar pelas fases.' }]
    model
      .mockResolvedValueOnce({
        frases: [
          { texto: 'Ah, entendi!', fato: null },
          { texto: 'A Lua não brilha sozinha.', fato: 1 },
          { texto: 'Ela leva uns 29 dias pra passar pelas fases!', fato: 2 },
        ],
      })
      .mockResolvedValueOnce({ apoiadas: [true] })
    const lines = await respond(two, { ...lesson, notebook: two, added: [1, 2] }, 'repeat', '')
    expect(lines).toEqual([
      { text: 'Ah, entendi!', fact: null },
      { text: 'Ela leva uns 29 dias pra passar pelas fases!', fact: 2 },
      { text: 'A Lua reflete a luz do Sol.', fact: 1 },
    ])
  })
})

describe('explain', () => {
  const lua = [
    { n: 1, text: 'A Lua não tem luz própria.' },
    { n: 2, text: 'A Lua reflete a luz do Sol.' },
  ]

  it('goes over the facts and drops a sentence with an untaught word before the judge sees it', async () => {
    model
      .mockResolvedValueOnce({
        frases: [
          { texto: 'A Lua não tem luz própria.', fato: 1 },
          { texto: 'A Lua é um satélite que reflete o Sol.', fato: 2 },
          { texto: 'A Lua reflete a luz do Sol.', fato: 2 },
        ],
      })
      .mockResolvedValueOnce({ apoiadas: [true, true] })
    const lines = await explain(lua, 'Me explica de volta de um jeito mais simples')
    expect(lines.map((l) => l.text)).toEqual(['A Lua não tem luz própria.', 'A Lua reflete a luz do Sol.'])
    expect(model.mock.calls[1][2]).not.toContain('satélite')
  })

  it('answers as a question when nothing passes', async () => {
    model
      .mockResolvedValueOnce({ frases: [{ texto: 'A Lua é um satélite.', fato: 1 }] })
      .mockResolvedValueOnce({ frases: [] })
      .mockResolvedValueOnce({ fatos: [], palpite: null })
    expect(await explain(lua, 'Me dá um exemplo')).toEqual([{ text: DONT_KNOW, fact: null }])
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
