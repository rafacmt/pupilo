import { expect, it } from 'vitest'
import { toneOf } from './examiners'

it('gives each examiner its position as a tone', () => {
  expect(toneOf('Professora Exata')).toBe(1)
  expect(toneOf('Tia Exemplo')).toBe(3)
  expect(toneOf('Outra pessoa')).toBe(1)
})
