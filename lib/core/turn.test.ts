import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KEPT_GUESS, linesFor, RETRY, wrongGuess } from './lines'
import { note } from './note'
import { answer, explain, respond } from './reply'
import { teach, verdict } from './turn'

vi.mock('./note', () => ({ note: vi.fn() }))
vi.mock('./reply', async (original) => {
  const { reaction } = await original<typeof import('./reply')>()
  return { answer: vi.fn(), explain: vi.fn(), respond: vi.fn(), reaction }
})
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

  it('does not store a guess when a confirmation arrives without pending', async () => {
    noted.mockImplementation(async (_t, notebook) => ({ notebook, added: [], removed: false, kind: 'lesson' }))
    responded.mockResolvedValue([])
    const turn = await teach('Juros', facts, 'Sim!', '', 1, 'curious')
    expect(turn.notebook).toEqual(facts)
    expect(turn.added).toEqual([])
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
    const turn = await teach('Juros', facts, 'Porque juros são o preço do dinheiro.', '', 1, 'curious', null, ['O que são juros?'], true)
    expect(turn.lines).toEqual([{ text: RETRY, fact: null }])
    expect(turn.added).toEqual([3])
    expect(responded).not.toHaveBeenCalled()
  })

  it.each([
    ['pt', 'Isso, porque traduzir leva mais tempo.'],
    ['pt', 'Porque traduzir leva mais tempo.'],
    ['en', 'Yes, because translating takes more time.'],
  ] as const)('gives a newly noted causal continuation the floor in %s', async (locale, message) => {
    const notebook = [...facts, { n: 3, text: message }]
    noted.mockResolvedValue({ notebook, added: [3], removed: false, kind: 'lesson' })
    const result = await teach('Filmes', facts, message, '', 4, 'curious', null, [], false, locale)
    expect(result.notebook).toEqual(notebook)
    expect(result.move).toBe('repeat')
    expect(result.lines).toHaveLength(1)
    expect(linesFor(locale).NOTED).toContain(result.lines[0].text)
    expect(responded).not.toHaveBeenCalled()
  })

  it('a continuation with a request still gets a teach-back', async () => {
    noted.mockResolvedValue({ ...unchanged('request'), added: [3] })
    explained.mockResolvedValue([{ text: facts[0].text, fact: 1 }])
    const message = 'Porque demora mais. Me explica de volta?'
    await teach('Filmes', facts, message, '', 3, 'curious')
    expect(explained).toHaveBeenCalledWith(facts, message, 'pt')
  })

  it('a correction or a guess confirmation still takes its usual path', async () => {
    responded.mockResolvedValue([])
    noted.mockResolvedValueOnce({ ...unchanged('lesson'), added: [1] })
    await teach('Filmes', facts, 'Porque demora mais. Na verdade, demora menos.', '', 3, 'curious')
    expect(responded).toHaveBeenCalledTimes(1)
    noted.mockResolvedValueOnce({ ...unchanged('lesson'), added: [3] })
    const result = await teach('Filmes', facts, 'Sim, porque demora mais.', '', 3, 'curious', { text: 'demora', from: [1] })
    expect(result.verdict).toBe('yes')
    expect(responded).toHaveBeenCalledTimes(2)
  })

  it('a causal opening alone is not a newly noted reason', async () => {
    noted.mockResolvedValue(unchanged('lesson'))
    responded.mockResolvedValue([{ text: 'Tá, mas por que é assim?', fact: null }])
    const result = await teach('Filmes', facts, 'Porque sim.', 'Por que demora?', 3, 'curious')
    expect(result.move).toBe('insist')
  })

  it('records a closed question as a receipt and keeps the question out of the note step', async () => {
    const message = 'Traduzir o filme leva mais tempo.'
    const last = 'E se a criança não entende o filme?'
    noted.mockResolvedValue({ notebook: [...facts, { n: 3, text: message }], added: [3], removed: false, kind: 'lesson' })
    responded.mockResolvedValue([{ text: 'Tá, peguei.', fact: null }])
    const result = await teach('Filmes', facts, message, last, 4, 'curious')
    expect(noted).toHaveBeenCalledWith('Filmes', facts, message, 'pt')
    expect(responded).toHaveBeenCalledWith(result.notebook, expect.anything(), 'connect', message, last, 4, 'pt')
    expect(result.move).toBe('repeat')
    expect(result.added).toEqual([3])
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
