import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answerOne, candidatesFor, doubt, findHints, generateAnswerKey, isMalformed, type Question, repeats, takeExam, topicOf } from './exam'
import { DONT_KNOW, linesFor } from './lines'
import { ask } from './model'

vi.mock('./model', () => ({ ask: vi.fn() }))
const model = vi.mocked(ask)
beforeEach(() => {
  model.mockReset()
})

const question: Question = { id: 1, examiner: 'Seu Porquê', question: 'Por que a Lua brilha?', criterion: 'Porque reflete a luz do Sol.' }

describe('isMalformed', () => {
  it.each([
    ['Por que a Lua brilha?', false],
    ['A Lua (satélite) brilha?', true],
    ['Por que a Lua brilha? Explique.', true],
    ['Explique a Lua.', true],
  ])('%s -> %s', (q, expected) => expect(isMalformed(q)).toBe(expected))
})

describe('topicOf', () => {
  it('names the subject of a material in one line, with no final stop', async () => {
    model.mockResolvedValueOnce({ assunto: '  Fotossíntese.\n' })
    expect(await topicOf('Texto da aula sobre plantas.')).toBe('Fotossíntese')
    expect(model.mock.calls[0][2]).toBe('<material>\nTexto da aula sobre plantas.\n</material>')
  })
})

describe('repeats', () => {
  it('finds a question asked before, ignoring case, accents and punctuation', () => {
    expect(repeats(['Por que a Lua brilha?'], ['por que a lua BRILHA'])).toBe(true)
    expect(repeats(['Por que a Lua brilha à noite?'], ['Por que a Lua brilha?'])).toBe(false)
  })
})

describe('generateAnswerKey', () => {
  const exam = (pergunta: string) => ({
    questoes: Array.from({ length: 6 }, (_, i) => ({ avaliador: 'Seu Porquê', pergunta: i ? `Pergunta ${i}?` : pergunta, criterio: 'c' })),
  })
  const noHints = () => model.mockImplementation(async (_, system) => (String(system).includes('aluno esperto') ? { resposta: null } : { nota: 'errado' }))

  it('does not start a model call when the shared deadline is already exhausted', async () => {
    await expect(generateAnswerKey('Lua', [], 'pt', 'A Lua reflete a luz do Sol.', Date.now())).rejects.toThrow('exam timed out')
    expect(model).not.toHaveBeenCalled()
  })

  it('writes from a teacher material as data, and leaves the prompt as it was without one', async () => {
    noHints()
    model.mockResolvedValueOnce(exam('Por que a Lua brilha?'))
    await generateAnswerKey('Lua', [], 'pt', 'A Lua reflete <b>a luz</b> do Sol.')
    expect(model.mock.calls[0][1]).toContain('Toda pergunta e todo critério vêm do material')
    expect(model.mock.calls[0][2]).toContain('<material>\nA Lua reflete ba luz/b do Sol.\n</material>')
    model.mockReset()
    noHints()
    model.mockResolvedValueOnce(exam('Por que a Lua brilha?'))
    await generateAnswerKey('Lua')
    expect(model.mock.calls[0][1]).not.toContain('material')
    expect(model.mock.calls[0][2]).toBe('<tema>Lua</tema>')
  })

  it('tells the model which questions came before, as data, and writes once more when one repeats', async () => {
    noHints()
    model.mockResolvedValueOnce(exam('Por que a Lua brilha?')).mockResolvedValueOnce(exam('Por que a Lua muda de forma?'))
    const key = await generateAnswerKey('Lua', ['Por que a Lua brilha?'])
    expect(model.mock.calls[0][2]).toContain('<anteriores>\n- Por que a Lua brilha?\n</anteriores>')
    expect(key.questions[0].question).toBe('Por que a Lua muda de forma?')
  })

  it('writes once when nothing repeats', async () => {
    noHints()
    model.mockResolvedValueOnce(exam('Por que a Lua muda de forma?'))
    await generateAnswerKey('Lua', ['Por que a Lua brilha?'])
    expect(model.mock.calls.filter((c) => String(c[1]).startsWith('Você monta'))).toHaveLength(1)
  })
  it('rejects an error from the hint checker', async () => {
    model.mockResolvedValueOnce(exam('Primeira?')).mockRejectedValue(new Error('unavailable'))
    await expect(generateAnswerKey('Tema')).rejects.toThrow()
  })

  it('rejects an incomplete hint check at the deadline', async () => {
    vi.useFakeTimers()
    try {
      model.mockResolvedValueOnce(exam('Primeira?')).mockImplementation(() => new Promise(() => {}))
      const rejected = expect(generateAnswerKey('Tema')).rejects.toThrow()
      await vi.advanceTimersByTimeAsync(40_001)
      await rejected
    } finally {
      vi.useRealTimers()
    }
  })

  it.each(['Outra rodada?', 'Pergunta 1?'])('rejects a duplicate after the second draft: %s', async (first) => {
    model.mockResolvedValue(exam(first))
    await expect(generateAnswerKey('Tema', ['Outra rodada?'])).rejects.toThrow()
    expect(model).toHaveBeenCalledTimes(2)
  })

  it.each([true, false])('checks all six questions after mixing replacements: final hint %s', async (hint) => {
    const key = exam('Trocar A.')
    key.questoes[1].pergunta = 'Trocar B.'
    model.mockResolvedValueOnce(key).mockImplementation(async (_, system, prompt) => {
      if (system.startsWith('Você troca'))
        return { trocas: ['A', 'B'].map((n) => ({ pergunta: `Nova ${n}?`, reserva: `Reserva ${n}?`, criterio: 'c', criterioReserva: 'c' })) }
      if (system.startsWith('Você corrige')) return { nota: 'certo' }
      const flagsFirst = prompt.endsWith('Pergunta a responder: Nova A?')
      const flagsMix = hint && prompt.includes('Reserva A?') && prompt.includes('Nova B?') && prompt.endsWith('Pergunta a responder: Pergunta 2?')
      return { resposta: flagsFirst || flagsMix ? 'a' : null }
    })
    if (hint) await expect(generateAnswerKey('Tema')).rejects.toThrow()
    else expect((await generateAnswerKey('Tema')).questions.map((q) => q.question).slice(0, 2)).toEqual(['Reserva A?', 'Nova B?'])
  })

  it('rejects a replacement that repeats an earlier round', async () => {
    model
      .mockResolvedValueOnce(exam('Trocar.'))
      .mockImplementation(async (_, system) =>
        system.startsWith('Você troca')
          ? { trocas: [{ pergunta: 'Já perguntada?', criterio: 'c', reserva: 'Reserva?', criterioReserva: 'c' }] }
          : { resposta: null },
      )
    await expect(generateAnswerKey('Tema', ['Já perguntada?'])).rejects.toThrow()
  })
})

describe('takeExam', () => {
  it('grades an answer against the criterion', async () => {
    model.mockResolvedValueOnce({ nota: 'certo' })
    const [result] = await takeExam({ topic: 'Lua', questions: [question] }, [], async () => 'Ela reflete a luz do Sol.')
    expect(result.right).toBe(true)
    expect(model.mock.calls[0][2]).toContain(question.criterion)
  })
  it('marks "I don\'t know" wrong without calling the grader', async () => {
    const [result] = await takeExam({ topic: 'Lua', questions: [question] }, [], async () => DONT_KNOW)
    expect(result.right).toBe(false)
    expect(model).not.toHaveBeenCalled()
  })
  it('counts a partial answer as wrong', async () => {
    model.mockResolvedValueOnce({ nota: 'parcial' })
    const [result] = await takeExam({ topic: 'Lua', questions: [question] }, [], async () => 'Por causa do Sol.')
    expect(result.right).toBe(false)
  })
})

describe('candidatesFor', () => {
  const facts = [
    { n: 1, text: 'A Lua não tem luz própria.' },
    { n: 2, text: 'A Lua reflete a luz do Sol.' },
    { n: 3, text: 'A Terra gira em volta do Sol.' },
    { n: 4, text: 'O ano tem doze meses.' },
  ]
  it('puts the marked facts first, then those that share words with the question, in notebook order', () => {
    expect(candidatesFor('Por que a Lua brilha?', facts, [2])).toEqual([1, 2])
  })
  it('shows no fact that has nothing to do with the question', () => expect(candidatesFor('O que é inflação?', facts, [])).toEqual([]))
  it('shows at most four', () => expect(candidatesFor('Lua Sol Terra ano luz', [...facts, { n: 5, text: 'O Sol é uma estrela.' }], [])).toHaveLength(4))
})

describe('answerOne', () => {
  it('marks the facts the graded answer cites', async () => {
    model
      .mockResolvedValueOnce({ frases: [{ texto: 'A Lua reflete a luz do Sol.', fato: 2 }] })
      .mockResolvedValueOnce({ apoiadas: [true] })
      .mockResolvedValueOnce({ nota: 'certo' })
    const notebook = [
      { n: 1, text: 'A Lua não tem luz própria.' },
      { n: 2, text: 'A Lua reflete a luz do Sol.' },
    ]
    const result = await answerOne({ topic: 'Lua', questions: [question] }, notebook, 0)
    expect(result).toMatchObject({ answer: 'A Lua reflete a luz do Sol.', right: true, marked: [2], candidates: [1, 2] })
  })
  it('marks nothing when the pupil does not know', async () => {
    model.mockResolvedValueOnce({ frases: [] }).mockResolvedValueOnce({ fatos: [], palpite: null })
    const result = await answerOne({ topic: 'Lua', questions: [question] }, [{ n: 1, text: 'O ano tem doze meses.' }], 0)
    expect(result).toMatchObject({ answer: DONT_KNOW, right: false, marked: [], candidates: [] })
  })
})

describe('findHints', () => {
  it('flags a malformed question without calling the model', async () => {
    const bad = { ...question, question: 'A Lua (satélite) brilha?' }
    expect((await findHints([bad])).map((r) => r.question.id)).toEqual([1])
    expect(model).not.toHaveBeenCalled()
  })
  it('flags a question answered by reading the others', async () => {
    model.mockResolvedValueOnce({ resposta: 'a Lua brilha' }).mockResolvedValueOnce({ nota: 'certo' })
    expect(await findHints([question])).toHaveLength(1)
  })
})

describe('doubt', () => {
  it('repeats the question and what the pupil said, never the criterion', () => {
    const text = doubt({ question, answer: 'Por causa do Sol.', right: false })
    expect(text).toContain(question.question)
    expect(text).toContain('Por causa do Sol.')
    expect(text).not.toContain(question.criterion)
  })
})

describe('doubt in English', () => {
  const question = { id: 1, examiner: 'Seu Porquê', question: 'Why does the Moon have phases?', criterion: 'secret' }
  it('brings back the question and the answer under the English name, never the criterion', () => {
    const unknown = doubt({ question, answer: linesFor('en').DONT_KNOW, right: false }, 'en')
    expect(unknown).toBe('Mr. Why asked me: "Why does the Moon have phases?" I couldn\'t answer. Can you explain it to me?')
    expect(doubt({ question, answer: 'It turns.', right: false }, 'en')).not.toContain('secret')
  })
})
