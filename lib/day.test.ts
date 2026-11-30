import { expect, test } from 'vitest'
import { dayBreaks, dayLabel } from './day'

const now = new Date(2026, 10, 30, 10).getTime()

test('names today, yesterday and older days', () => {
  expect(dayLabel(new Date(2026, 10, 30, 0, 5).getTime(), now)).toBe('Hoje')
  expect(dayLabel(new Date(2026, 10, 29, 23).getTime(), now)).toBe('Ontem')
  expect(dayLabel(new Date(2026, 10, 12).getTime(), now)).toBe('12 de novembro')
  expect(dayLabel(new Date(2025, 10, 12).getTime(), now)).toBe('12 de novembro de 2025')
})

test('breaks only where a dated message starts a new day', () => {
  const chat = [{}, { at: new Date(2026, 10, 12, 9).getTime() }, {}, { at: new Date(2026, 10, 12, 18).getTime() }, { at: now }, {}]
  expect([...dayBreaks(chat, now)]).toEqual([
    [1, '12 de novembro'],
    [4, 'Hoje'],
  ])
})
