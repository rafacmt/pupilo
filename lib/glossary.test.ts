import { describe, expect, it } from 'vitest'
import { glossary } from './glossary'

describe('glossary', () => {
  it('lists each taught content word once, with its facts, in alphabetical order', () => {
    const list = glossary([
      { n: 1, text: 'Fotossíntese é como a planta fabrica o alimento.' },
      { n: 2, text: 'A planta precisa de luz.' },
      { n: 3, text: 'Acho que a planta usa luz', from: [1, 2] },
    ])
    expect(list).toEqual([
      { word: 'alimento', facts: [1] },
      { word: 'fabrica', facts: [1] },
      { word: 'fotossíntese', facts: [1] },
      { word: 'luz', facts: [2] },
      { word: 'planta', facts: [1, 2] },
    ])
  })

  it('keeps a capital found away from the start of a sentence', () => {
    expect(glossary([{ n: 1, text: 'Terra é um planeta. A Lua gira.' }]).map((e) => e.word)).toEqual(['gira', 'Lua', 'planeta', 'terra'])
  })
})
