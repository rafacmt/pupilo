import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KEPT_GUESS, RETRY, wrongGuess } from './lines'
import { note } from './note'
import { answer, explain, respond } from './reply'
import { teach, verdict } from './turn'

vi.mock('./note', () => ({ note: vi.fn() }))
vi.mock('./reply', () => ({ answer: vi.fn(), explain: vi.fn(), respond: vi.fn() }))
const noted = vi.mocked(note)
const answered = vi.mocked(answer)
const explained = vi.mocked(explain)
const responded = vi.mocked(respond)
beforeEach(() => vi.resetAllMocks())

const facts = [
  { n: 1, text: 'Uma pessoa aplicou 1000 reais.' },
  { n: 2, text: 'A taxa é de 10% ao mês.' },
]
const unchanged = (kind: 'lesson' | 'question' | 'request' | 'chat') => ({ notebook: facts, added: [], removed: false, kind })

describe('verdict', () => {
  it.each([
    ['Sim!', 'yes'],
    ['Isso mesmo', 'yes'],
    ['Isso!', 'yes'],
    ['Isso, certinho', 'yes'],
    ['Isso está errado', 'no'],
    ['Isso não está certo', 'no'],
    ['Isso acontece todo mês', null],
    ['Tá certo', 'yes'],
    ['Sim, não tem erro', 'yes'],
    ['Não.', 'no'],
    ['Acho que não', 'no'],
    ['Nada a ver', 'no'],
    ['Me explica de novo', null],
  ])('reads "%s" as %s', (message, expected) => expect(verdict(message)).toBe(expected))
})

describe('teach', () => {
  it('answers a question instead of choosing a move', async () => {
    noted.mockResolvedValue(unchanged('question'))
    answered.mockResolvedValue([{ text: 'A taxa é de 10% ao mês.', fact: 2 }])
    const turn = await teach('Juros', facts, 'Qual é a taxa', '', 1, 'curious')
    expect(turn.move).toBeNull()
    expect(turn.lines).toEqual([{ text: 'A taxa é de 10% ao mês.', fact: 2 }])
    expect(responded).not.toHaveBeenCalled()
  })

  it('explains back on a request, not with the exam answer', async () => {
    noted.mockResolvedValue(unchanged('request'))
    explained.mockResolvedValue([{ text: 'A pessoa aplicou 1000 reais.', fact: 1 }])
    const turn = await teach('Juros', facts, 'Me explica de volta', '', 1, 'curious')
    expect(turn.move).toBeNull()
    expect(explained).toHaveBeenCalledWith(facts, 'Me explica de volta', 'pt')
    expect(answered).not.toHaveBeenCalled()
  })

  it('stores a confirmed guess with the facts it came from', async () => {
    noted.mockImplementation(async (_t, notebook) => ({ notebook, added: [], removed: false, kind: 'lesson' }))
    const pending = { text: 'ela tem 1.100 reais', from: [1, 2] }
    const turn = await teach('Juros', facts, 'Sim!', '', 1, 'curious', pending)
    expect(turn.notebook.at(-1)).toEqual({ n: 3, ...pending })
    expect(turn.added).toEqual([3])
    expect(turn.lines).toEqual([{ text: KEPT_GUESS, fact: null }])
  })

  it('treats a confirmation that teaches nothing as chat, not as unclear', async () => {
    noted.mockResolvedValue(unchanged('lesson'))
    responded.mockResolvedValue([])
    const turn = await teach('Terra', facts, 'isso mesmo, loucura né?', 'E sem o eixo?', 1, 'curious')
    expect(turn.move).toBe('chat')
  })

  it("never hands the pupil's echo to the note step, so a confirmation cannot store it as a fact", async () => {
    noted.mockResolvedValue(unchanged('chat'))
    responded.mockResolvedValue([])
    await teach('Lua', facts, 'isso mesmo, legal né?', 'Ah, entendi! 5 dias para passar por todas as fases?!', 1, 'curious')
    expect(noted).toHaveBeenCalledWith('Lua', facts, 'isso mesmo, legal né?', 'pt')
  })

  it('leaves the notebook as it was when the user confirms a fact it already has', async () => {
    const juros = [{ n: 1, text: 'Os juros entram na conta do mês seguinte.' }]
    noted.mockResolvedValue({ ...unchanged('chat'), notebook: juros })
    responded.mockResolvedValue([])
    const turn = await teach('Juros', juros, 'isso mesmo, loucura né?', 'Os juros entram na conta do mês seguinte?!', 1, 'curious')
    expect(noted).toHaveBeenCalledWith('Juros', juros, 'isso mesmo, loucura né?', 'pt')
    expect(turn.notebook).toEqual(juros)
  })

  it('ignores a pending guess whose facts are gone', async () => {
    noted.mockResolvedValue(unchanged('chat'))
    responded.mockResolvedValue([])
    const turn = await teach('Juros', facts, 'Sim!', '', 1, 'curious', { text: 'x', from: [9] })
    expect(turn.verdict).toBeNull()
    expect(turn.move).toBe('chat')
  })

  it('keeps a guess out of the notebook when the user says it is wrong', async () => {
    noted.mockImplementation(async (_topic, notebook) => ({ notebook, added: [], removed: false, kind: 'chat' }))
    const pending = { text: 'ela tem 1.100 reais', from: [1, 2] }
    const turn = await teach('Juros', facts, 'Isso está errado.', '', 1, 'curious', pending)
    expect(turn.verdict).toBe('no')
    expect(turn.notebook).toEqual(facts)
    expect(turn.added).toEqual([])
  })

  it('asks which of the joined facts it misread when the user says a guess is wrong', async () => {
    noted.mockResolvedValue(unchanged('lesson'))
    const turn = await teach('Juros', facts, 'Não.', '', 1, 'curious', { text: 'ela tem 1.100 reais', from: [1, 2] })
    expect(turn.lines).toEqual([{ text: 'Ih, então não é isso. Eu juntei o 1 e o 2. Qual dos dois eu entendi errado?', fact: null }])
    expect(wrongGuess([1, 2, 5])).toBe('Ih, então não é isso. Eu juntei o 1, o 2 e o 5. Qual deles eu entendi errado?')
  })

  it('while an exam doubt is open, notes a new fact and offers to try again, with no move and no reply call', async () => {
    noted.mockResolvedValue({ ...unchanged('lesson'), notebook: [...facts, { n: 3, text: 'Juros são o preço do dinheiro.' }], added: [3] })
    const turn = await teach('Juros', facts, 'Juros são o preço do dinheiro.', '', 1, 'curious', null, ['O que são juros?'], true)
    expect(turn.lines).toEqual([{ text: RETRY, fact: null }])
    expect(turn.added).toEqual([3])
    expect(responded).not.toHaveBeenCalled()
  })

  it('without an open doubt, the same fact gets the usual move', async () => {
    noted.mockResolvedValue({ ...unchanged('lesson'), notebook: [...facts, { n: 3, text: 'Juros são o preço do dinheiro.' }], added: [3] })
    responded.mockResolvedValue([{ text: 'Por quê?', fact: null }])
    await teach('Juros', facts, 'Juros são o preço do dinheiro.', '', 1, 'curious', null, ['O que são juros?'])
    expect(responded).toHaveBeenCalledWith(expect.anything(), expect.anything(), expect.any(String), 'Juros são o preço do dinheiro.', '', 1, 'pt')
  })
})

describe('verdict in English', () => {
  it('reads a yes and a no', () => {
    expect(verdict('Yes, exactly', 'en')).toBe('yes')
    expect(verdict("That's right!", 'en')).toBe('yes')
    expect(verdict('No, that is wrong', 'en')).toBe('no')
    expect(verdict('The Moon has phases', 'en')).toBeNull()
  })

  it('speaks its fixed lines in English', async () => {
    noted.mockResolvedValue({ notebook: facts, added: [3], removed: false, kind: 'lesson' })
    const turn = await teach('Juros', facts, 'Interest is charged monthly.', '', 1, 'curious', null, [], true, 'en')
    expect(turn.lines).toEqual([{ text: 'Noted. Can I try answering again?', fact: null }])
    expect(noted).toHaveBeenCalledWith('Juros', facts, 'Interest is charged monthly.', 'en')
  })
})
