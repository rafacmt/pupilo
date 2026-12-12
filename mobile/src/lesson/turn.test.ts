import { linesFor } from '@pupilo/lib/core/lines'
import { newPupil } from '@pupilo/lib/pupils'
import { describe, expect, it } from 'vitest'
import { askedRecord, cleanMessage, notedMessages, ownWordsRecord, repliedRecord, replyMessages, type TurnReply, turnBody } from './turn'

const pupil = { ...newPupil('p1', 'Lia', 'Fases da Lua', 'blue'), notebook: [{ n: 1, text: 'A Lua reflete a luz do Sol' }] }
const teacher = { from: 'me' as const, text: 'A Lua tem fases' }

const reply = (over: Partial<TurnReply> = {}): TurnReply => ({
  notebook: [...pupil.notebook, { n: 2, text: 'A Lua tem fases' }],
  added: [2],
  move: 'why',
  lines: [
    { text: linesFor('pt').NOTED[0], fact: null },
    { text: 'Por que isso acontece?', fact: null },
  ],
  events: ['fact.added'],
  look: null,
  ...over,
})

describe('a lesson turn', () => {
  it('collapses the message to one line', () => {
    expect(cleanMessage('  A Lua\n tem   fases ')).toBe('A Lua tem fases')
  })

  it('sends the pupil as the route expects', () => {
    const body = turnBody(pupil, 'A Lua tem fases', false)
    expect(body).toMatchObject({ topic: 'Fases da Lua', turn: 1, temperament: 'curious', doubt: false, last: '' })
  })

  it('splits an opening reaction into its own bubble', () => {
    expect(replyMessages(reply().lines, 'pt').map((m) => m.from === 'pupil' && m.text)).toEqual([linesFor('pt').NOTED[0], 'Por que isso acontece?'])
  })

  it('names what was noted, fact or guess', () => {
    const r = reply({ notebook: [...reply().notebook, { n: 3, text: 'x', from: [1] }], added: [2, 3] })
    expect(notedMessages(r, 'en')).toEqual([{ from: 'noted', text: 'Noted in the notebook · fact 2, guess 3' }])
    expect(notedMessages(reply({ added: [] }), 'pt')).toEqual([])
  })

  it('records the reply, the day taught and how the fact came', () => {
    const asked = askedRecord(pupil, teacher)
    const next = repliedRecord(pupil, asked, teacher, reply(), 'typed', false, 'pt', '2026-12-10')
    expect(next.turn).toBe(1)
    expect(next.taughtTurns).toBe(1)
    expect(next.days).toEqual(['2026-12-10'])
    expect(next.notebook.find((f) => f.n === 2)?.how).toBe('typed')
    expect(next.chat.map((m) => m.from)).toEqual(['me', 'noted', 'pupil', 'pupil'])
  })

  it('counts a chat move as no turn and a lone "não sei" as untaught', () => {
    const asked = askedRecord(pupil, teacher)
    const dontKnow = reply({ added: [], move: null, notebook: pupil.notebook, lines: [{ text: linesFor('pt').DONT_KNOW, fact: null }] })
    const next = repliedRecord(pupil, asked, teacher, dontKnow, 'typed', false, 'pt')
    expect(next.turn).toBe(0)
    expect(next.untaught).toBe(1)
    expect(next.days).toBeUndefined()
  })

  it('asks for the user’s own words after a long paste, with no route call', () => {
    const long = 'A Lua é o único satélite natural da Terra e gira ao redor dela em cerca de vinte e sete dias e meio.'
    const asked = askedRecord(pupil, { from: 'me', text: long })
    const own = ownWordsRecord(pupil, asked, long, long.length, 'pt')
    expect(own?.rewrite).toEqual({ source: 0 })
    expect(own?.chat.at(-1)).toEqual({ from: 'pupil', text: linesFor('pt').OWN_WORDS })
    expect(ownWordsRecord(pupil, asked, 'A Lua tem fases', 0, 'pt')).toBeNull()
  })
})
