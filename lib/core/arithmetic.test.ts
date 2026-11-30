import { describe, expect, it } from 'vitest'
import { calculate, parseNumber } from './arithmetic'

describe('parseNumber', () => {
  it('reads Brazilian notation', () => {
    expect(parseNumber('1.000')).toBe(1000)
    expect(parseNumber('1.000,5')).toBe(1000.5)
    expect(parseNumber('10%')).toBe(10)
  })
})

describe('calculate', () => {
  const facts = 'Uma pessoa aplicou 1.000 reais a uma taxa de 10% ao mês. Ela tirou 250 reais.'

  it('adds a percentage on top of a value', () => expect(calculate({ a: 1000, op: '+', b: 10 }, facts)).toBe('1.100'))
  it('takes a percentage of a value', () => expect(calculate({ a: 1000, op: '*', b: 10 }, facts)).toBe('100'))
  it('does plain sums', () => expect(calculate({ a: 1000, op: '-', b: 250 }, facts)).toBe('750'))
  it('refuses a number that is not written in the facts', () => expect(calculate({ a: 1000, op: '+', b: 7 }, facts)).toBeNull())
  it('refuses a result that is not finite', () => expect(calculate({ a: 0, op: '/', b: 0 }, '0 e 0')).toBeNull())
  it('keeps the percent sign when both numbers are percentages', () => expect(calculate({ a: 10, op: '+', b: 5 }, 'subiu 10% e depois 5%')).toBe('15%'))
})

describe('in English', () => {
  it('reads and writes English notation', () => {
    expect(calculate({ a: 1000, op: '*', b: 1.5 }, 'It costs 1,000 dollars and grows 1.5 times.', 'en')).toBe('1,500')
    expect(calculate({ a: 29.5, op: '*', b: 2 }, 'A cycle takes 29.5 days, twice is 2 cycles.', 'en')).toBe('59')
    expect(calculate({ a: 100, op: '+', b: 10 }, 'It was 100 and went up 10%.', 'en')).toBe('110')
    expect(calculate({ a: 7, op: '+', b: 1 }, 'It was 100.', 'en')).toBeNull()
  })
})
