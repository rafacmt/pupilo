import { describe, expect, it } from 'vitest'
import {
  attention,
  type ClassStudent,
  cumulative,
  firstName,
  howShares,
  isCode,
  missRate,
  normalizeCode,
  restoredFacts,
  shares,
  studentCode,
  worstFirst,
} from './escola'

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
  it('preserves PUP within a six-character code and strips a complete prefix', () => {
    expect(normalizeCode('PUP7K3')).toBe('PUP-PUP7K3')
    expect(normalizeCode('7PUPK3')).toBe('PUP-7PUPK3')
    expect(normalizeCode('PUPPUP7K3')).toBe('PUP-PUP7K3')
    expect(normalizeCode('PUP-PUP7K3')).toBe('PUP-PUP7K3')
    expect(isCode(normalizeCode('PUP-7K3'))).toBe(false)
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
    expect(missRate({ assignment_id: 'a', question_no: 1, question: null, missed: 3, answered: 4, untaught: 0 })).toBe(0.75)
    expect(missRate({ assignment_id: 'a', question_no: 1, question: null, missed: 0, answered: 0, untaught: 0 })).toBe(0)
  })
})

describe('shares', () => {
  it('splits the answers, and is all zero with none', () => {
    expect(shares({ knows: 2, wrong: 1, untaught: 1 })).toEqual({ knows: 0.5, wrong: 0.25, untaught: 0.25 })
    expect(shares({ knows: 0, wrong: 0, untaught: 0 })).toEqual({ knows: 0, wrong: 0, untaught: 0 })
  })
})

describe('cumulative', () => {
  it('runs the total of facts week by week', () => {
    expect(
      cumulative([
        { week: 'a', facts: 2 },
        { week: 'b', facts: 0 },
        { week: 'c', facts: 3 },
      ]),
    ).toEqual([2, 2, 5])
  })
})

describe('worstFirst', () => {
  it('orders by the share missed, then by question number', () => {
    const gap = (question_no: number, missed: number) => ({ assignment_id: 'a', question_no, question: null, missed, answered: 4, untaught: 0 })
    expect(worstFirst([gap(1, 1), gap(2, 3), gap(3, 3)]).map((g) => g.question_no)).toEqual([2, 3, 1])
  })
})

describe('howShares', () => {
  it('is each way of teaching over all facts', () => {
    expect(howShares({ typed: 2, spoken: 1, pasted: 1, drawn: 0 })).toEqual({ typed: 0.5, spoken: 0.25, pasted: 0.25, drawn: 0 })
    expect(howShares({ typed: 0, spoken: 0, pasted: 0, drawn: 0 }).typed).toBe(0)
  })
})

describe('studentCode', () => {
  it('reads a personal code typed in any case, with or without the dash', () => {
    expect(studentCode(' alu-7k3q x9ab ')).toBe('ALU-7K3QX9AB')
    expect(studentCode('ALU7K3QX9AB')).toBe('ALU-7K3QX9AB')
  })
  it('refuses a class code or a short one', () => {
    expect(studentCode('PUP-7K3QX9')).toBeNull()
    expect(studentCode('ALU-7K3')).toBeNull()
  })
})

describe('restoredFacts', () => {
  it('brings back numbered facts with how they were taught and drops anything else', () => {
    const saved = [
      { n: 1, text: 'A folha é verde', how: 'spoken', at: '2026-12-12T10:00:00Z' },
      { n: 2, text: 'Plantas fazem fotossíntese', how: 'drawn' },
      { n: 0, text: 'sem número' },
      { text: 'sem n' },
      'texto',
    ]
    expect(restoredFacts(saved)).toEqual([
      { n: 1, text: 'A folha é verde', how: 'spoken' },
      { n: 2, text: 'Plantas fazem fotossíntese', how: 'typed' },
    ])
    expect(restoredFacts(null)).toEqual([])
  })
})
