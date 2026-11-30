import { expect, it } from 'vitest'
import { DEFAULTS, parsePreferences } from './preferences'

it('gives the defaults for nothing stored, broken JSON or unknown values', () => {
  expect(parsePreferences(null)).toEqual(DEFAULTS)
  expect(parsePreferences('{')).toEqual(DEFAULTS)
  expect(parsePreferences('{"theme":"blue","motion":"fast","text":"larger","drawing":"yes","coverFlow":1}')).toEqual(DEFAULTS)
})

it('keeps the stored choices', () => {
  expect(parsePreferences('{"theme":"dark","motion":"reduce","text":3,"drawing":true,"coverFlow":true}')).toEqual({
    theme: 'dark',
    motion: 'reduce',
    text: 3,
    drawing: true,
    coverFlow: true,
  })
})

it('keeps the cover flow off once it was turned off', () => {
  expect(parsePreferences('{"coverFlow":false}').coverFlow).toBe(false)
})

it('takes only a position of the text sizes', () => {
  for (const text of [5, -1, 1.5, '2']) expect(parsePreferences(JSON.stringify({ text }))).toEqual(DEFAULTS)
})
