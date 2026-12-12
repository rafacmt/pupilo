import { expect, it } from 'vitest'
import { DEFAULTS, parsePreferences } from './preferences'

it('gives the defaults for nothing stored, broken JSON or unknown values', () => {
  expect(parsePreferences(null)).toEqual(DEFAULTS)
  expect(parsePreferences('{')).toEqual(DEFAULTS)
  expect(
    parsePreferences('{"theme":"blue","contrast":"more","motion":"fast","text":"huge","areas":"math","teach":"singing","sidebar":"hidden","ruling":"lined"}'),
  ).toEqual(DEFAULTS)
})

it('keeps the stored choices', () => {
  expect(
    parsePreferences(
      '{"theme":"dark","contrast":"high","motion":"reduce","text":3,"areas":["math"],"teach":"speaking","settingsOffered":true,"drawing":true,"sounds":false,"ruling":"staff","turningShelf":true,"pupilStyle":"drawn","sidebar":"rail","locale":"en"}',
    ),
  ).toEqual({
    theme: 'dark',
    contrast: 'high',
    motion: 'reduce',
    text: 3,
    areas: ['math'],
    teach: 'speaking',
    settingsOffered: true,
    drawing: true,
    sounds: false,
    ruling: 'staff',
    turningShelf: true,
    pupilStyle: 'drawn',
    sidebar: 'rail',
    locale: 'en',
  })
})

it('keeps normal contrast unless the user chose high', () => {
  expect(parsePreferences(null).contrast).toBe('normal')
  expect(parsePreferences('{"contrast":true}').contrast).toBe('normal')
  expect(parsePreferences('{"contrast":"high"}').contrast).toBe('high')
})

it('offers the settings card until it was shown once, and reads anything else as not shown', () => {
  expect(parsePreferences(null).settingsOffered).toBe(false)
  expect(parsePreferences('{"settingsOffered":"yes"}').settingsOffered).toBe(false)
})

it('keeps only known areas, once each, in the order of the list', () => {
  expect(parsePreferences('{"areas":["humanities","astrology","math","math"]}').areas).toEqual(['math', 'humanities'])
})

it('reads the old larger size as 120%, and an index outside the list as 100%', () => {
  expect(parsePreferences('{"text":"larger"}').text).toBe(2)
  expect(parsePreferences('{"text":5}').text).toBe(0)
  expect(parsePreferences('{"text":1.5}').text).toBe(0)
})

it('opens the wall shelf unless the user turned the turning shelf on, ignoring the coverFlow stored while it was the default', () => {
  expect(parsePreferences(null).turningShelf).toBe(false)
  expect(parsePreferences('{"coverFlow":true}').turningShelf).toBe(false)
  expect(parsePreferences('{"turningShelf":true}').turningShelf).toBe(true)
})

it('shows the drawn pupil unless the user chose the 3D one, also for preferences stored before the choice existed', () => {
  expect(parsePreferences(null).pupilStyle).toBe('drawn')
  expect(parsePreferences('{"theme":"dark","turningShelf":false}').pupilStyle).toBe('drawn')
  expect(parsePreferences('{"pupilStyle":"3d"}').pupilStyle).toBe('3d')
  expect(parsePreferences('{"pupilStyle":"flat"}').pupilStyle).toBe('drawn')
})

it('opens the sidebar unless the user collapsed it to the rail', () => {
  expect(parsePreferences(null).sidebar).toBe('open')
  expect(parsePreferences('{"sidebar":"rail"}').sidebar).toBe('rail')
  expect(parsePreferences('{"sidebar":true}').sidebar).toBe('open')
})

it('takes the language from the browser until one is stored', () => {
  expect(parsePreferences(null, 'pt-PT').locale).toBe('pt')
  expect(parsePreferences(null, 'en-US').locale).toBe('en')
  expect(parsePreferences('{', 'fr').locale).toBe('en')
  expect(parsePreferences('{"locale":"pt"}', 'en-US').locale).toBe('pt')
  expect(parsePreferences('{"locale":"de"}', 'pt-BR').locale).toBe('pt')
})
