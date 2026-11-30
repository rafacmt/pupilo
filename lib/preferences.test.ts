import { expect, it } from 'vitest'
import { DEFAULTS, parsePreferences } from './preferences'

it('gives the defaults for nothing stored, broken JSON or unknown values', () => {
  expect(parsePreferences(null)).toEqual(DEFAULTS)
  expect(parsePreferences('{')).toEqual(DEFAULTS)
  expect(parsePreferences('{"motion":"fast","text":"larger"}')).toEqual(DEFAULTS)
})

it('keeps the stored choices', () => {
  expect(parsePreferences('{"motion":"reduce","text":3}')).toEqual({ motion: 'reduce', text: 3 })
})

it('takes only a position of the text sizes', () => {
  for (const text of [5, -1, 1.5, '2']) expect(parsePreferences(JSON.stringify({ text }))).toEqual(DEFAULTS)
})
