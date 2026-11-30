import { expect, it } from 'vitest'
import { stepLabel, withStep } from './trail'

it('names the facts a step touched', () => {
  expect(stepLabel({ kind: 'noted', added: [4], removed: false, notebook: [] })).toBe('Anotou 1 fato · fato 4')
  expect(stepLabel({ kind: 'noted', added: [4, 5], removed: false, notebook: [] })).toBe('Anotou 2 fatos · fatos 4 e 5')
  expect(stepLabel({ kind: 'looked', facts: [2] })).toBe('Achou o fato 2')
  expect(stepLabel({ kind: 'looked', facts: [] })).toBe('Não achou nada no caderno')
  expect(stepLabel({ kind: 'premises', facts: [1, 2, 3] })).toBe('Juntou os fatos 1, 2 e 3')
  expect(stepLabel({ kind: 'calculated' })).toBe('Fez uma conta')
})

it('reads a message with nothing to note the same way whatever it said', () => {
  expect(stepLabel({ kind: 'noted', added: [], removed: false, notebook: [] })).toBe('Leu o que você escreveu')
})

it('reads an exam question without repeating it', () =>
  expect(stepLabel({ kind: 'asked', examiner: 'Seu Porquê', question: 'Por quê?' })).toBe('Leu a pergunta'))

it('keeps trail lines unique', () => {
  const once = withStep([], { kind: 'checked' })
  expect(withStep(once, { kind: 'checked' })).toEqual(['Conferiu com o caderno'])
})

it('names the steps in English', () => {
  expect(stepLabel({ kind: 'noted', added: [4], removed: false, notebook: [] }, 'en')).toBe('Noted 1 fact · fact 4')
  expect(stepLabel({ kind: 'noted', added: [4, 5], removed: false, notebook: [] }, 'en')).toBe('Noted 2 facts · facts 4 and 5')
  expect(stepLabel({ kind: 'noted', added: [], removed: false, notebook: [] }, 'en')).toBe('Read what you wrote')
  expect(stepLabel({ kind: 'looked', facts: [] }, 'en')).toBe('Found nothing in the notebook')
  expect(stepLabel({ kind: 'premises', facts: [1, 2, 3] }, 'en')).toBe('Joined facts 1, 2 and 3')
  expect(withStep(['Checked against the notebook'], { kind: 'checked' }, 'en')).toEqual(['Checked against the notebook'])
})
