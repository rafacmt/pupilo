import { expect, it } from 'vitest'
import { DEFAULTS, parsePreferences } from './preferences'

it('gives the defaults for nothing stored, broken JSON or unknown values', () => {
  expect(parsePreferences(null)).toEqual(DEFAULTS)
  expect(parsePreferences('{')).toEqual(DEFAULTS)
  expect(parsePreferences('{"motion":"fast","text":"huge","areas":"math","teach":"singing"}')).toEqual(DEFAULTS)
})

it('keeps the stored choices', () => {
  expect(parsePreferences('{"motion":"reduce","text":"larger","areas":["math"],"teach":"speaking","settingsOffered":true,"drawing":true}')).toEqual({
    motion: 'reduce',
    text: 'larger',
    areas: ['math'],
    teach: 'speaking',
    settingsOffered: true,
    drawing: true,
  })
})

it('offers the settings card until it was shown once, and reads anything else as not shown', () => {
  expect(parsePreferences(null).settingsOffered).toBe(false)
  expect(parsePreferences('{"settingsOffered":"yes"}').settingsOffered).toBe(false)
})

it('keeps only known areas, once each, in the order of the list', () => {
  expect(parsePreferences('{"areas":["humanities","astrology","math","math"]}').areas).toEqual(['math', 'humanities'])
})
