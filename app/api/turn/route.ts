import { z } from 'zod'
import { turnEvents } from '../../../lib/core/events'
import { look } from '../../../lib/core/look'
import { teach } from '../../../lib/core/turn'
import { drawingPart, isDrawing, WHAT_IS_THIS } from '../../../lib/drawing'
import { MESSAGE_MAX } from '../../../lib/message'
import { guess, line, locale, notebook, streamed, topic } from '../input'

export const maxDuration = 60

const NOTEBOOK_FULL = { pt: 'Ih, meu caderno encheu. Me ajuda a riscar alguma coisa?', en: 'Oh, my notebook is full. Can you help me cross something out?' }

const input = z.object({
  topic,
  notebook,
  message: line(MESSAGE_MAX).trim().min(1),
  last: line(2000),
  turn: z.number().int().min(0).max(100_000),
  temperament: z.enum(['curious', 'wary', 'hasty']),
  pending: guess.nullish(),
  doubts: z.array(line(300)).max(6).default([]),
  doubt: z.boolean().default(false),
  drawing: z.string().refine(isDrawing).optional(),
  drawingReply: drawingPart.optional(),
  locale,
})

export const POST = streamed(input, async (p) => {
  // A failed look only loses the pupil's question about the drawing, never the turn.
  const [turn, unexplained] = await Promise.all([
    teach(
      p.topic,
      p.notebook,
      p.message,
      p.drawingReply ? WHAT_IS_THIS[p.locale] : p.last,
      p.turn,
      p.temperament,
      p.pending ?? null,
      p.doubts,
      p.doubt,
      p.locale,
    ),
    p.drawing ? look(p.drawing, p.message).catch(() => null) : null,
  ])
  if (!notebook.safeParse(turn.notebook).success)
    return { notebook: p.notebook, added: [], move: 'unclear', lines: [{ text: NOTEBOOK_FULL[p.locale], fact: null }], events: ['message.unclear'], look: null }
  return { notebook: turn.notebook, added: turn.added, move: turn.move, lines: turn.lines, events: turnEvents(turn), look: unexplained }
})
