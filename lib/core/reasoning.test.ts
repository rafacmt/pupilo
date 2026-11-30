import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ask } from './model'
import { close, guess } from './reasoning'

vi.mock('./model', () => ({ ask: vi.fn() }))
const model = vi.mocked(ask)
beforeEach(() => model.mockReset())

const facts = [
  { n: 1, text: 'Uma pessoa aplicou 1000 reais.' },
  { n: 2, text: 'A taxa é de 10% ao mês.' },
]

describe('close', () => {
  it('puts in the result computed by code', () => {
    expect(close({ texto: 'depois de um mês ela tem [conta] reais', conta: { a: 1000, op: '+', b: 10 } }, facts)).toBe('depois de um mês ela tem 1.100 reais')
  })
  it('keeps the units the model copied for operands with the same number', () => {
    expect(
      close({ texto: 'o preço fica [conta] reais', conta: { a: '10', op: '-', b: '10%' } }, [{ n: 1, text: 'O preço é 10 reais, com 10% de desconto.' }]),
    ).toBe('o preço fica 9 reais')
  })
  it('strips the lead-in and the final stop', () =>
    expect(close({ texto: 'Então, eu acho que a pessoa aplicou reais.', conta: null }, facts)).toBe('a pessoa aplicou reais'))
  it('refuses a sum with a number that is not in the facts', () =>
    expect(close({ texto: 'ela tem [conta]', conta: { a: 1000, op: '+', b: 3 } }, facts)).toBeNull())
  it('refuses a sum the text does not mark', () => expect(close({ texto: 'ela tem 1100', conta: { a: 1000, op: '+', b: 10 } }, facts)).toBeNull())
  it('refuses a word the premises do not have', () => expect(close({ texto: 'a pessoa ficou rica', conta: null }, facts)).toBeNull())
})

describe('guess', () => {
  it('keeps the facts a conclusion came from', async () => {
    model
      .mockResolvedValueOnce({ fatos: [1, 2], palpite: null })
      .mockResolvedValueOnce({ conclusoes: [{ texto: 'depois de um mês ela tem [conta] reais', conta: { a: 1000, op: '+', b: 10 } }] })
      .mockResolvedValueOnce({ frase: 1 })
    expect(await guess(facts, '<pergunta>Quanto ela tem?</pergunta>', true)).toEqual({ text: 'depois de um mês ela tem 1.100 reais', from: [1, 2] })
  })

  it('reuses a stored guess that answers the question', async () => {
    model.mockResolvedValueOnce({ fatos: [], palpite: 3 })
    const notebook = [...facts, { n: 3, text: 'ela tem 1.100 reais', from: [1, 2] }]
    expect(await guess(notebook, 'pergunta', true)).toEqual({ text: 'ela tem 1.100 reais', from: [1, 2] })
    expect(model).toHaveBeenCalledTimes(1)
  })

  it('gives up when no premise is picked', async () => {
    model.mockResolvedValueOnce({ fatos: [], palpite: null })
    expect(await guess(facts, 'pergunta', true)).toBeNull()
  })

  it('tries once more when every conclusion fails the checks, then gives up', async () => {
    model.mockResolvedValueOnce({ fatos: [1], palpite: null }).mockResolvedValue({ conclusoes: [{ texto: 'ela ficou rica', conta: null }] })
    expect(await guess(facts, 'pergunta', false)).toBeNull()
    expect(model).toHaveBeenCalledTimes(3)
  })
})
