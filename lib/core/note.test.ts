import { beforeEach, expect, it, vi } from 'vitest'
import { ask } from './model'
import { note } from './note'

vi.mock('./model', () => ({ ask: vi.fn() }))
const model = vi.mocked(ask)
beforeEach(() => model.mockReset())

it('maps the kind of message and applies the edits', async () => {
  model.mockResolvedValue({ fala: 'pedido', operacoes: [{ tipo: 'acrescentar', n: null, texto: 'A taxa é de 10% ao mês.', contradiz: null }] })
  const result = await note('Juros', [], 'A taxa é de 10% ao mês. Me dá um exemplo?')
  expect(result.kind).toBe('request')
  expect(result.notebook).toEqual([{ n: 1, text: 'A taxa é de 10% ao mês.' }])
  expect(result.added).toEqual([1])
})

it("never shows the model the pupil's own lines, so an echo cannot be confirmed into a fact", async () => {
  model.mockResolvedValue({ fala: 'conversa', operacoes: [] })
  await note('Lua', [{ n: 1, text: 'A Lua leva cerca de 29,5 dias para passar por todas as fases.' }], 'isso mesmo, legal né?')
  const [, system, prompt] = model.mock.calls[0]
  expect(prompt).not.toContain('aluno')
  expect(system).toContain('Uma confirmação')
  expect(system).toContain('nunca vira fato')
})

it('sends only taught facts to the model, never guesses', async () => {
  model.mockResolvedValue({ fala: 'conversa', operacoes: [] })
  await note(
    'Juros',
    [
      { n: 1, text: 'Fato.' },
      { n: 2, text: 'palpite', from: [1] },
    ],
    'oi',
  )
  const prompt = model.mock.calls[0][2]
  expect(prompt).toContain('1. Fato.')
  expect(prompt).not.toContain('palpite')
})
