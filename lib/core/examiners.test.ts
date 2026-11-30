import { expect, it } from 'vitest'
import { EXAMINERS, examinerName, toneOf } from './examiners'

it('gives each examiner its position as a tone', () => {
  expect(toneOf('Professora Exata')).toBe(1)
  expect(toneOf('Tia Exemplo')).toBe(3)
  expect(toneOf('Outra pessoa')).toBe(1)
})

it('shows the examiners by English names in English and keeps the Portuguese id', () => {
  expect(EXAMINERS.map((e) => examinerName(e, 'en'))).toEqual(['Ms. Exact', 'Mr. Why', 'Aunt Example'])
  expect(examinerName('Tia Exemplo', 'pt')).toBe('Tia Exemplo')
})
