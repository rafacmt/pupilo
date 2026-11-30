import { z } from 'zod'
import { turnEvents } from '../../../lib/core/events'
import { teach } from '../../../lib/core/turn'
import { guess, line, notebook, streamed, topic } from '../input'

export const maxDuration = 60

const NOTEBOOK_FULL = 'Ih, meu caderno encheu. Me ajuda a riscar alguma coisa?'

const input = z.object({
  topic,
  notebook,
  message: line(500).trim().min(1),
  last: line(2000),
  turn: z.number().int().min(0).max(100_000),
  temperament: z.enum(['curious', 'wary', 'hasty']),
  pending: guess.nullish(),
  doubts: z.array(line(300)).max(6).default([]),
  doubt: z.boolean().default(false),
})

export const POST = streamed(input, async (p) => {
  const turn = await teach(p.topic, p.notebook, p.message, p.last, p.turn, p.temperament, p.pending ?? null, p.doubts, p.doubt)
  if (!notebook.safeParse(turn.notebook).success)
    return { notebook: p.notebook, added: [], move: 'unclear', lines: [{ text: NOTEBOOK_FULL, fact: null }], events: ['message.unclear'] }
  return { notebook: turn.notebook, added: turn.added, move: turn.move, lines: turn.lines, events: turnEvents(turn) }
})
