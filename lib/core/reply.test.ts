import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CHAT, DONT_KNOW, INSIST, NOTED, REACTIONS } from './lines'
import { ask } from './model'
import { aboutMe, answer, contradiction, echoOf, explain, reaction, respond } from './reply'

vi.mock('./model', () => ({ ask: vi.fn() }))
const model = vi.mocked(ask)
beforeEach(() => model.mockReset())

const facts = [{ n: 1, text: 'A Lua reflete a luz do Sol.' }]
const lesson = { notebook: facts, added: [1], removed: false, conflict: null, kind: 'lesson' as const }

describe('respond', () => {
  it('answers chat with a fixed line for what the user did, different from the last one, and no model call', async () => {
    const first = await respond(facts, { ...lesson, added: [], kind: 'chat' }, 'chat', 'isso mesmo')
    expect(CHAT.confirmed).toContain(first[0].text)
    const second = await respond(facts, { ...lesson, added: [], kind: 'chat' }, 'chat', 'isso mesmo', first[0].text)
    expect(second[0].text).not.toBe(first[0].text)
    expect(CHAT.laugh).toContain((await respond(facts, { ...lesson, added: [], kind: 'chat' }, 'chat', 'kkkkk'))[0].text)
    expect(model).not.toHaveBeenCalled()
  })

  it('asks once more why, from a fixed line, when the answer added nothing', async () => {
    expect(INSIST).toContain((await respond(facts, { ...lesson, added: [] }, 'insist', 'porque sim'))[0].text)
  })

  it('opens a what-if question and keeps curiosity verbs, but not new names', async () => {
    model.mockResolvedValueOnce({
      frases: [
        { texto: 'Nossa!', fato: null },
        { texto: 'E se a Lua parasse, o que aconteceria com a luz do Sol?', fato: null },
        { texto: 'E as marés?', fato: null },
      ],
    })
    const lines = await respond(facts, lesson, 'whatIf', 'A Lua reflete a luz do Sol.')
    expect(lines[1].text).toMatch(/^(Fiquei pensando|Me bateu uma curiosidade|Uma dúvida): e se a Lua parasse/)
    expect(lines.some((l) => l.text.includes('marés'))).toBe(false)
  })

  it('keeps an echo of the user without asking the judge', async () => {
    model.mockResolvedValueOnce({
      frases: [
        { texto: 'Nossa!', fato: null },
        { texto: '6 meses de escuridão total?!', fato: null },
      ],
    })
    const lines = await respond(facts, lesson, 'repeat', 'Haveria 6 meses de escuridão total e frio extremo.')
    expect(NOTED).toContain(lines[0].text)
    expect(lines.slice(1).map((l) => l.text)).toEqual(['6 meses de escuridão total?!'])
    expect(model).toHaveBeenCalledTimes(1)
  })

  it('when everything is cut, echoes the user and asks why or how instead of reciting the facts', async () => {
    model.mockResolvedValueOnce({ frases: [{ texto: 'A Lua tem crateras.', fato: null }] })
    const lines = await respond(facts, lesson, 'repeat', 'A Lua reflete a luz do Sol.')
    expect(lines[1].text).toBe('“A Lua reflete a luz do Sol.”')
    expect(['Por que isso acontece?', 'Como isso funciona?']).toContain(lines[2].text)
    expect(lines.some((l) => l.fact === 1)).toBe(false)
    expect(model).toHaveBeenCalledTimes(1)
  })

  it('falls back without an echo when the last clause does not stand on its own', async () => {
    model.mockResolvedValueOnce({ frases: [{ texto: 'A Lua tem crateras.', fato: null }] })
    const lines = await respond(facts, lesson, 'repeat', 'Você usa o dinheiro de outra pessoa durante um tempo, e sem o dinheiro de outra pessoa.')
    expect(lines).toHaveLength(2)
    expect(['Por que isso acontece?', 'Como isso funciona?']).toContain(lines[1].text)
  })

  it('drops a cited sentence with an untaught word before the judge sees it', async () => {
    model.mockResolvedValueOnce({ frases: [{ texto: 'A Lua reflete a luz do Sol, mais ou menos um mês.', fato: 1 }] })
    await respond(facts, lesson, 'repeat', 'A Lua reflete a luz do Sol.')
    expect(model).toHaveBeenCalledTimes(1)
  })

  it('does not open with the same reaction as last time', async () => {
    model.mockResolvedValueOnce({
      frases: [
        { texto: 'Nossa!', fato: null },
        { texto: 'luz do Sol?!', fato: null },
      ],
    })
    const lines = await respond(facts, lesson, 'repeat', 'A Lua reflete a luz do Sol.', 'Nossa! E por quê?')
    expect(lines[0].text).not.toBe('Nossa!')
    expect(lines[1].text).toBe('luz do Sol?!')
  })

  it('drops a sentence that recites a long fact whole', async () => {
    const long = [{ n: 1, text: 'O verão acontece quando o nosso lado da Terra está virado para o Sol.' }]
    model.mockResolvedValueOnce({ frases: [{ texto: 'Então o verão acontece quando o nosso lado da Terra está virado para o Sol!', fato: 1 }] })
    const lines = await respond(long, { ...lesson, notebook: long }, 'repeat', long[0].text)
    expect(lines.some((l) => l.fact === 1)).toBe(false)
    expect(model).toHaveBeenCalledTimes(1)
  })

  it('keeps a reply to about thirty words', async () => {
    const long = { texto: 'A Lua reflete a luz do Sol.', fato: 1 }
    model.mockResolvedValueOnce({ frases: [long, long, long, long, long, long] }).mockResolvedValueOnce({ apoiadas: [true, true, true, true, true, true] })
    const lines = await respond(facts, lesson, 'repeat', '')
    expect(
      lines
        .map((l) => l.text)
        .join(' ')
        .split(' ').length,
    ).toBeLessThanOrEqual(30)
  })
})

describe('the opening reaction of a lesson reply', () => {
  const question = { texto: 'Por que a Lua reflete a luz do Sol?', fato: null }
  const reply = async (frases: { texto: string; fato: number | null }[], message = 'A Lua reflete a luz do Sol.') => {
    model.mockReset()
    model.mockResolvedValueOnce({ frases }).mockResolvedValue({ apoiadas: frases.map(() => true) })
    return respond(facts, lesson, 'why', message)
  }

  it('drops every reaction the model writes, "Hmm, não entendi." included, and opens with a noted one', async () => {
    for (const r of REACTIONS) {
      const alone = await reply([{ texto: r, fato: null }, question])
      expect(NOTED).toContain(alone[0].text)
      expect(alone.slice(1).map((l) => l.text)).toEqual([question.texto])
      const joined = await reply([{ texto: `${r} ${question.texto}`, fato: null }])
      expect(NOTED).toContain(joined[0].text)
      expect(joined.slice(1).map((l) => l.text)).toEqual([question.texto])
    }
  })

  it('opens with a reaction when the model wrote none, whatever the message says', async () => {
    const right = await reply([question], 'A Lua reflete a luz do Sol.')
    const wrong = await reply([question], 'A Lua tem luz própria.')
    expect(NOTED).toContain(right[0].text)
    expect(wrong[0].text).toBe(right[0].text)
  })

  it('still checks the words and the judge on what the model wrote', async () => {
    const lines = await reply([
      { texto: 'Hmm, não entendi. A Lua é um satélite.', fato: 1 },
      { texto: 'Nossa! A Lua reflete a luz do Sol.', fato: 1 },
      question,
    ])
    expect(lines.map((l) => l.text)).not.toContain('A Lua é um satélite.')
    expect(model.mock.calls[1][2]).toContain('A Lua reflete a luz do Sol.')
    expect(model.mock.calls[1][2]).not.toContain('Nossa!')
  })
})

describe('aboutMe', () => {
  it('with an empty notebook, says so with the topic the user wrote', () => {
    const [line] = aboutMe([], 'Juros compostos', [], '')
    expect(line.text).toContain('Juros compostos')
    expect(line.text).not.toBe(DONT_KNOW)
  })
  it('with facts, says how much it noted, the last fact and an open doubt, then asks what comes next', () => {
    const lines = aboutMe(facts, 'Lua', ['Por que a Lua muda?'], '').map((l) => l.text)
    expect(lines).toEqual([
      'Já anotei 1 fato. O último foi: “A Lua reflete a luz do Sol.”',
      'Ainda tô com dúvida nisso: “Por que a Lua muda?”',
      'O que vem depois?',
    ])
  })
})

describe('aboutMe with a long fact', () => {
  it('shows the last fact whole, never cut in the middle', () => {
    const long = [{ n: 1, text: 'Na Lua nova a face iluminada fica virada para o lado oposto da Terra, por isso quase não dá para ver.' }]
    expect(aboutMe(long, 'Lua', [], '')[0].text).toContain('por isso quase não dá para ver.”')
  })
})

describe('echoOf', () => {
  it('quotes the last clause whole, with a full stop that states nothing', () => {
    expect(echoOf('Um dia duraria um ano — haveria escuridão total e frio extremo.')?.text).toBe('“Haveria escuridão total e frio extremo.”')
  })
  it('echoes nothing when the last clause is long or opens with a preposition or a conjunction', () => {
    expect(echoOf('Um dia duraria um ano — com 6 meses de escuridão total e frio extremo.')).toBeNull()
    expect(echoOf('Você pega emprestado, de outra pessoa durante um tempo.')).toBeNull()
    expect(echoOf('Paga depois, e sem o dinheiro de outra pessoa.')).toBeNull()
  })
  it('has nothing to echo in a short message', () => expect(echoOf('Sim.')).toBeNull())
  it('does not cut a number at its decimal or thousands mark', () => {
    expect(echoOf('A Lua orbita a Terra, leva cerca de 29,5 dias.')?.text).toBe('“Leva cerca de 29,5 dias.”')
    expect(echoOf('Ela aplicou 1.000 reais a 10% ao mês.')?.text).toBe('“Ela aplicou 1.000 reais a 10% ao mês.”')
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

  it('drops every reaction the model writes, alone or at the start of a sentence', async () => {
    model.mockResolvedValueOnce({
      frases: [
        { texto: 'Nossa!', fato: null },
        { texto: 'Uau, isso é novo pra mim. A Lua reflete a luz do Sol.', fato: 2 },
      ],
    })
    model.mockResolvedValueOnce({ apoiadas: [true] })
    expect((await explain(lua, 'Me explica de volta')).map((l) => l.text)).toEqual(['A Lua reflete a luz do Sol.'])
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

describe('reaction', () => {
  it('rotates through the noted lines by turn number alone, never repeating the last opening', () => {
    expect(NOTED).toContain(reaction('', 0).text)
    expect(reaction('', 1).text).not.toBe(reaction('', 0).text)
    expect(reaction('', 3).text).toBe(reaction('', 3 + NOTED.length).text)
    for (let turn = 0; turn < 20; turn++) {
      const last = reaction('', turn).text
      expect(reaction(`${last} Por que isso acontece?`, turn + 1).text).not.toBe(last)
    }
  })
  it('opens with no surprise line', () => {
    for (const line of ['Nossa!', 'Eita!', 'Uau, isso é novo pra mim.', 'Opa, essa eu não sabia.', 'Olha só!', 'Legal!', 'Fiquei curioso.'])
      expect(NOTED).not.toContain(line)
  })
})

describe('the opening on a turn that noted nothing', () => {
  it('opens with no receipt line, so "Anotei." is never false', async () => {
    const nothing = { ...lesson, added: [] }
    model.mockResolvedValueOnce({ frases: [{ texto: 'Por que a Lua reflete a luz do Sol?', fato: null }] }).mockResolvedValue({ apoiadas: [true] })
    const asked = await respond(facts, nothing, 'why', 'A Lua reflete a luz do Sol.')
    expect(asked.some((l) => NOTED.includes(l.text))).toBe(false)
    model.mockReset()
    model.mockResolvedValue({ frases: [] })
    const cut = await respond(facts, nothing, 'why', 'A Lua reflete a luz do Sol.')
    expect(cut.some((l) => NOTED.includes(l.text))).toBe(false)
    const plant = [
      { n: 1, text: 'A planta faz alimento.' },
      { n: 2, text: 'A planta não faz alimento.' },
    ]
    const clash = await respond(plant, { notebook: plant, added: [], removed: false, conflict: [1, 2], kind: 'lesson' }, 'contradiction', 'x')
    expect(clash.some((l) => NOTED.includes(l.text))).toBe(false)
  })
})

describe('contradiction', () => {
  const plant = [
    { n: 2, text: 'A fotossíntese acontece nas raízes da planta.' },
    { n: 4, text: 'A fotossíntese acontece nos cloroplastos.' },
  ]
  it('quotes both facts whole by number and asks which one holds', () => {
    expect(contradiction(plant, [2, 4]).map((l) => l.text)).toEqual([
      'No caderno tem o 2: “A fotossíntese acontece nas raízes da planta.”',
      'E o 4: “A fotossíntese acontece nos cloroplastos.” Qual dos dois vale?',
    ])
  })
  it('puts the lower number first and closes a fact with a full stop when it has none', () => {
    const open = [
      { n: 2, text: 'A fotossíntese acontece nas raízes da planta' },
      { n: 4, text: 'A fotossíntese acontece nos cloroplastos.' },
    ]
    expect(contradiction(open, [4, 2]).map((l) => l.text)).toEqual([
      'No caderno tem o 2: “A fotossíntese acontece nas raízes da planta.”',
      'E o 4: “A fotossíntese acontece nos cloroplastos.” Qual dos dois vale?',
    ])
  })
  it('is built in code in a lesson reply, with no model call', async () => {
    const lines = await respond(
      plant,
      { notebook: plant, added: [4], removed: false, conflict: [2, 4], kind: 'lesson' },
      'contradiction',
      'Nos cloroplastos.',
      '',
      2,
    )
    expect(lines[0]).toEqual(reaction('', 2))
    expect(lines.slice(1)).toEqual(contradiction(plant, [2, 4]))
    expect(model).not.toHaveBeenCalled()
  })
})
