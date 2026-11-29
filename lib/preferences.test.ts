import { expect, it } from 'vitest'
import { DEFAULTS, parsePreferences } from './preferences'

it('gives the defaults for nothing stored, broken JSON or unknown values', () => {
  expect(parsePreferences(null)).toEqual(DEFAULTS)
  expect(parsePreferences('{')).toEqual(DEFAULTS)
  expect(parsePreferences('{"motion":"fast","text":"huge"}')).toEqual(DEFAULTS)
})

it('keeps the stored choices', () => {
  expect(parsePreferences('{"motion":"reduce","text":"larger"}')).toEqual({ motion: 'reduce', text: 'larger' })
})
