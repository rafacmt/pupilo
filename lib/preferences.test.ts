import { expect, it } from 'vitest'
import { DEFAULTS, parsePreferences } from './preferences'

it('gives the defaults for nothing stored, broken JSON or unknown values', () => {
  expect(parsePreferences(null)).toEqual(DEFAULTS)
  expect(parsePreferences('{')).toEqual(DEFAULTS)
  expect(parsePreferences('{"motion":"fast","text":"huge","areas":"math","teach":"singing"}')).toEqual(DEFAULTS)
})

it('keeps the stored choices', () => {
  expect(parsePreferences('{"motion":"reduce","text":"larger","areas":["math"],"teach":"speaking"}')).toEqual({
    motion: 'reduce',
    text: 'larger',
    areas: ['math'],
    teach: 'speaking',
  })
})

it('keeps only known areas, once each, in the order of the list', () => {
  expect(parsePreferences('{"areas":["humanities","astrology","math","math"]}').areas).toEqual(['math', 'humanities'])
})
