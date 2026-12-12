import { describe, expect, it } from 'vitest'
import { attention, type ClassStudent, firstName, isCode, missRate, normalizeCode } from './escola'

const NOW = Date.parse('2026-12-12T12:00:00Z')

function student(over: Partial<ClassStudent>): ClassStudent {
  return {
    member_id: 'm',
    name: 'Ana',
    joined_at: '2026-12-06T12:00:00Z',
    demo: true,
    facts: 10,
    pasted: 0,
    doubts: 0,
    level: 1,
    last_active: '2026-12-12T10:00:00Z',
    score: 4,
    answered: 6,
    predicted: 5,
    ...over,
  }
}

describe('normalizeCode', () => {
  it('upper-cases, drops spaces and dashes, and adds the prefix', () => {
    expect(normalizeCode(' pup-7k3 qx9 ')).toBe('PUP-7K3QX9')
    expect(normalizeCode('7k3qx9')).toBe('PUP-7K3QX9')
  })
  it('gives a code isCode accepts only with 6 characters', () => {
    expect(isCode(normalizeCode('7k3qx9'))).toBe(true)
    expect(isCode(normalizeCode('7k3'))).toBe(false)
  })
})

describe('firstName', () => {
  it('trims and collapses spaces', () => {
    expect(firstName('  Lia   Maria ')).toBe('Lia Maria')
  })
  it('refuses an empty or too long name', () => {
    expect(firstName('   ')).toBeNull()
    expect(firstName('a'.repeat(41))).toBeNull()
  })
})

describe('attention', () => {
  it('is empty for a student who teaches in their own words, recently, and predicts well', () => {
    expect(attention(student({}), NOW)).toEqual([])
  })
  it('flags more than half the facts pasted', () => {
    expect(attention(student({ facts: 4, pasted: 3 }), NOW)).toEqual(['pasted'])
    expect(attention(student({ facts: 4, pasted: 2 }), NOW)).toEqual([])
  })
  it('flags 7 days without a lesson', () => {
    expect(attention(student({ last_active: '2026-12-05T12:00:00Z' }), NOW)).toEqual(['idle'])
  })
  it('flags a prediction 3 or more above the result, only once an exam was taken', () => {
    expect(attention(student({ predicted: 6, score: 2 }), NOW)).toEqual(['overconfident'])
    expect(attention(student({ predicted: 6, score: 0, answered: 0 }), NOW)).toEqual([])
  })
})

describe('missRate', () => {
  it('is the share missed, and 0 with no answers', () => {
    expect(missRate({ assignment_id: 'a', question_no: 1, question: null, missed: 3, answered: 4 })).toBe(0.75)
    expect(missRate({ assignment_id: 'a', question_no: 1, question: null, missed: 0, answered: 0 })).toBe(0)
  })
})
