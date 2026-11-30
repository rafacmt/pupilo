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

it.each([
  ['pt' as const, 'O que você entendeu?'],
  ['en' as const, 'What did you understand?'],
])('recognises a standalone teach-back in %s without asking the note writer to infer or add a fact', async (locale, message) => {
  const notebook = [{ n: 1, text: 'A.' }]
  expect(await note('A', notebook, message, locale)).toEqual({ notebook, added: [], removed: false, kind: 'request' })
  expect(model).not.toHaveBeenCalled()
})

it('keeps status questions distinct from teach-back and still notes the teaching in a mixed request', async () => {
  model.mockResolvedValueOnce({ fala: 'aluno', operacoes: [] })
  expect((await note('Papel', [], 'Quantos fatos você anotou?')).kind).toBe('self')
  const text = 'O papel dobra, mas o papel molhado rasga.'
  model.mockResolvedValueOnce({ fala: 'pedido', operacoes: [{ tipo: 'acrescentar', n: null, texto: text, contradiz: null }] })
  expect(await note('Papel', [], `${text} O que você entendeu?`)).toEqual({ notebook: [{ n: 1, text }], added: [1], removed: false, kind: 'request' })
})

it('keeps a restatement read-only even if the model proposes edits and still applies an explicit correction', async () => {
  const notebook = [{ n: 1, text: 'A fita está na caixa.' }]
  const replacement = { tipo: 'trocar', n: 1, texto: 'A fita está no armário.', contradiz: null }
  model.mockResolvedValueOnce({
    fala: 'repeticao',
    operacoes: [
      replacement,
      { tipo: 'acrescentar', n: null, texto: 'Na caixa está a fita.', contradiz: null },
      { tipo: 'remover', n: 1, texto: null, contradiz: null },
    ],
  })
  expect(await note('Fita', notebook, 'Na caixa está a fita.')).toEqual({ notebook, added: [], removed: false, kind: 'known' })
  model.mockResolvedValueOnce({ fala: 'aula', operacoes: [replacement] })
  expect((await note('Fita', notebook, 'Na verdade a fita está no armário.')).notebook).toEqual([{ n: 1, text: replacement.texto }])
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

it('gives the same result whether or not the model flags a contradiction, so nothing downstream can tell', async () => {
  const notebook = [{ n: 1, text: 'As plantas usam a luz do sol para fazer o próprio alimento.' }]
  const said = (contradiz: number | null) => ({
    fala: 'aula',
    operacoes: [{ tipo: 'acrescentar', n: null, texto: 'A fotossíntese acontece nas raízes.', contradiz }],
  })
  model.mockResolvedValueOnce(said(1))
  const flagged = await note('Fotossíntese', notebook, 'A fotossíntese acontece nas raízes.')
  model.mockResolvedValueOnce(said(null))
  const plain = await note('Fotossíntese', notebook, 'A fotossíntese acontece nas raízes.')
  expect(flagged).toEqual(plain)
  expect(flagged.notebook).toEqual([...notebook, { n: 2, text: 'A fotossíntese acontece nas raízes.' }])
})
