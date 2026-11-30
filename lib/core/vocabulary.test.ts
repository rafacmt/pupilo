import { describe, expect, it } from 'vitest'
import type { Fact } from './notebook'
import { echoes, isQuestion, isReaction, onlyTaughtWords, rootOf, words } from './vocabulary'

const notebook: Fact[] = [{ n: 1, text: 'A planta retira do ar um gás chamado gás carbônico.' }]

describe('words', () => {
  it('lowercases and strips accents', () => expect(words('Gás Carbônico, não!')).toEqual(['gas', 'carbonico', 'nao']))
})

describe('onlyTaughtWords', () => {
  it('accepts words from the facts and function words', () => expect(onlyTaughtWords('Então a planta retira gás do ar!', notebook, '')).toBe(true))
  it('accepts another form of a taught word with the same root', () => expect(onlyTaughtWords('A planta retirou o gás', notebook, '')).toBe(true))
  it('rejects a term nobody taught', () => expect(onlyTaughtWords('A planta faz fotossíntese', notebook, '')).toBe(false))
  it('rejects a synonym', () => expect(onlyTaughtWords('A planta pega dióxido de carbono', notebook, '')).toBe(false))
  it('rejects a number that is not written', () => expect(onlyTaughtWords('Tem 3 gás', notebook, '')).toBe(false))
  it.each([
    ['pt', 'A planta leva 29,5 dias.', 'E o plantão?', false],
    ['pt', 'A planta leva 29,5 dias.', 'E as plantas?', true],
    ['pt', 'A questão tem um animal.', 'Os animais e as questões?', true],
    ['en', 'The planet has a moon.', 'What if the plane stopped?', false],
    ['pt', 'Leva 29,5 dias.', '5 dias?', false],
    ['en', 'It takes 29.5 days.', '5 days?', false],
    ['pt', 'Tem 1.000,5 reais.', 'Tem 1.000,5 reais?', true],
    ['en', 'It is 1,000.5.', 'Is it 1,000.5?', true],
    ['pt', 'Tem −3 graus.', 'Tem -3 graus?', true],
    ['pt', 'Tem −3 graus.', 'Tem 3 graus?', false],
    ['en', 'It is 10%.', 'Is it 10?', false],
  ] as const)('matches the taught token in %s: %s / %s', (locale, fact, question, permitted) => {
    expect(onlyTaughtWords(question, [{ n: 1, text: fact }], '', true, locale)).toBe(permitted)
  })
  it('accepts words from the extra context', () => expect(onlyTaughtWords('Tem 3 gás', notebook, '3')).toBe(true))
  it('rejects text in another script', () => expect(onlyTaughtWords('planta 植物', notebook, '')).toBe(false))
})

describe('echoes', () => {
  const said = 'Haveria 6 meses de escuridão total e frio extremo.'
  it("accepts a run of the user's words after an exclamation", () => expect(echoes('Nossa, 6 meses de escuridão total?!', said)).toBe(true))
  it('rejects words that are not consecutive in the message', () => expect(echoes('6 meses de frio?!', said)).toBe(false))
  it('keeps a number with its decimal mark, thousands mark or percent sign as one word', () => {
    const taught = 'A Lua leva cerca de 29,5 dias. Ela custa 1.000 reais a 10% ao mês.'
    expect(echoes('5 dias para passar?!', 'A Lua leva cerca de 29,5 dias para passar')).toBe(false)
    expect(echoes('29,5 dias?!', taught)).toBe(true)
    expect(echoes('000 reais?!', taught)).toBe(false)
    expect(echoes('1.000 reais?!', taught)).toBe(true)
    expect(echoes('10% ao mês?!', taught)).toBe(true)
  })
  it('rejects a single word and a long copy', () => {
    expect(echoes('Escuridão?!', said)).toBe(false)
    expect(echoes('a b c d e f g h i j k', 'a b c d e f g h i j k')).toBe(false)
  })
})

describe('line kinds', () => {
  it('spots questions and fixed reactions', () => {
    expect(isQuestion({ text: 'E o ar? ', fact: null })).toBe(true)
    expect(isReaction({ text: 'Legal!', fact: null })).toBe(true)
    expect(isReaction({ text: 'Legal demais!', fact: null })).toBe(false)
  })
})

describe('rootOf', () => {
  it('gives the first four letters of a word of five letters or more', () => expect(rootOf('rotacao')).toBe('rota'))
  it('gives no root to a short word or one with a digit', () => {
    expect(rootOf('lua')).toBeNull()
    expect(rootOf('fase1')).toBeNull()
  })
  it('lets no taught word with a digit lend its root to another word', () =>
    expect(onlyTaughtWords('fases', [{ n: 1, text: 'Na fase1 a Lua some.' }], '')).toBe(false))
})

describe('in English', () => {
  const moon: Fact[] = [{ n: 1, text: 'The Moon rotates around the Earth.' }]

  it('accepts taught words, their plurals and five-letter roots, and function words', () => {
    expect(onlyTaughtWords('The Moon rotates.', moon, '', false, 'en')).toBe(true)
    expect(onlyTaughtWords('The moons rotate around the Earth.', moon, '', false, 'en')).toBe(true)
    expect(onlyTaughtWords('Why does the Earth have a rotation?', moon, '', false, 'en')).toBe(true)
  })

  it('refuses a word nobody taught, synonyms included', () => {
    expect(onlyTaughtWords('The Moon orbits the Earth.', moon, '', false, 'en')).toBe(false)
    expect(onlyTaughtWords('The satellite rotates.', moon, '', false, 'en')).toBe(false)
  })

  it('lets only questions use the closed list of curiosity words', () => {
    expect(onlyTaughtWords('What if the Moon stopped?', moon, '', true, 'en')).toBe(true)
    expect(onlyTaughtWords('What if the Moon stopped?', moon, '', false, 'en')).toBe(false)
    expect(onlyTaughtWords('What if the Moon became a comet?', moon, '', true, 'en')).toBe(false)
  })

  it('joins less than the Portuguese rule: five letters of the singular', () => {
    expect(rootOf('photosynthesis', 'en')).toBe('photo')
    expect(rootOf('planets', 'en')).toBe('plane')
    expect(rootOf('moon', 'en')).toBeNull()
    expect(rootOf('rotação')).toBe('rota')
  })

  it('reads its own fixed reactions and an echo after an exclamation', () => {
    expect(isReaction({ text: 'Noted.', fact: null }, 'en')).toBe(true)
    expect(isReaction({ text: 'Anotei.', fact: null }, 'en')).toBe(false)
    expect(echoes('Wow, around the Earth', 'The Moon goes around the Earth.', 'en')).toBe(true)
  })
})
