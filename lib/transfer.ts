import { z } from 'zod'
import { GLASSES, MAX_STICKERS, STICKERS, TAB_SHAPES } from './badges'
import { drawingPart, isDrawing } from './drawing'
import { isExample } from './examples'
import { COLORS, KNOWN, type PupilRecord } from './pupils'
import { isObscene } from './topic'

/** Allows three UTF-8 bytes per UTF-16 code unit in a 5 Mi-unit browser store, plus the file envelope. */
export const MAX_BYTES = 16 * 1024 * 1024

const numbers = z.array(z.number().int())
const question = z.object({
  index: z.number().int(),
  examiner: z.string(),
  question: z.string(),
  alternatives: z.array(z.object({ fact: z.number().int(), text: z.string() })),
  marked: numbers,
  answer: z.string(),
  right: z.boolean(),
  learned: z.boolean().optional(),
  ungraded: z.literal(true).optional(),
})
const message = z.union([
  z.object({
    from: z.enum(['me', 'pupil', 'noted', 'system']),
    text: z.string(),
    steps: z.array(z.string()).optional(),
    seconds: z.number().optional(),
    drawing: z.string().refine(isDrawing).optional(),
    drawingPart: drawingPart.optional(),
    replyToDrawing: z.number().int().nonnegative().optional(),
  }),
  z.object({ from: z.literal('question'), question }),
  z.object({
    from: z.literal('result'),
    results: z.array(z.boolean()),
    known: z.array(z.string()),
    rejected: z.array(z.string()).optional(),
    unknown: z.array(z.string()),
    predicted: z.number().int().optional(),
    said: z.string().optional(),
  }),
])
const guess = z.object({ text: z.string(), from: numbers })
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const author = z.enum(['team', 'model', 'teacher'])

// The `satisfies` makes a field added to PupilRecord fail the type check here, instead of being dropped from the file without notice.
const pupilFields = z.object({
  id: z.string(),
  name: z.string().trim().min(1).max(16),
  color: z.enum(COLORS.map((c) => c.name)),
  topic: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .refine((t) => !isObscene(t)),
  temperament: z.enum(['curious', 'wary', 'hasty']),
  notebook: z.array(
    guess.extend({
      n: z.number().int().positive(),
      from: numbers.optional(),
      how: z.enum(['spoken', 'typed', 'pasted']).optional(),
    }),
  ),
  pending: guess.nullable(),
  chat: z.array(message),
  turn: z.number().int().min(0),
  // A file never carries a sealed exam, of this round or of an earlier one.
  sealed: z.null(),
  previous: z.never().optional(),
  score: z.number().int().nullable(),
  round: z.number().int().optional(),
  scores: numbers.optional(),
  examRounds: numbers.optional(),
  attempts: z
    .array(
      z.object({
        round: z.number().int(),
        review: z.literal(true).optional(),
        score: z.number().int(),
        day: day.optional(),
        author: author.optional(),
        predicted: z.number().int().optional(),
      }),
    )
    .optional(),
  invited: z.boolean().optional(),
  corrected: z.number().int().optional(),
  doubts: z.array(z.string()),
  failed: z.array(question).optional(),
  // A source is shown as a link with its host name, so only a whole https address may come in.
  sources: z
    .array(z.object({ title: z.string(), url: z.url({ protocol: /^https$/ }), snippet: z.string(), image: z.url({ protocol: /^https$/ }).optional() }))
    .optional(),
  taughtTurns: z.number().int().optional(),
  visited: numbers.optional(),
  known: z.enum(KNOWN.map((k) => k.value)).optional(),
  offered: z.literal(true).optional(),
  days: z.array(day).optional(),
  ownWords: z.number().int().optional(),
  untaught: z.number().int().optional(),
  sourceRead: z.enum(['opened', 'taught']).optional(),
  printed: z.number().int().optional(),
  headOnly: z.boolean().optional(),
  from: z.string().optional(),
  author: z.literal('teacher').optional(),
  context: z.object({ text: z.string().max(1000), facts: numbers }).optional(),
  unsent: z.object({ text: z.string().max(1000), pasted: z.number().int(), spoken: z.boolean() }).optional(),
  rewrite: z.object({ source: z.number().int().nonnegative(), drawing: z.string().refine(isDrawing).nullable().optional() }).optional(),
  drawingQuestion: z.number().int().nonnegative().optional(),
  archived: z.literal(true).optional(),
  wearing: z
    .object({
      glasses: z.enum(GLASSES.map((g) => g.value)).optional(),
      leather: z.boolean().optional(),
      ribbon: z.boolean().optional(),
      teeth: z.boolean().optional(),
      patch: z.boolean().optional(),
      hat: z.boolean().optional(),
      stickers: z.array(z.enum(STICKERS)).max(MAX_STICKERS).optional(),
      tabs: z.enum(TAB_SHAPES.map((t) => t.value)).optional(),
    })
    .optional(),
  escola: z.undefined().optional(),
} satisfies Record<keyof PupilRecord, z.ZodType>)

const pupil = pupilFields.refine((p) => {
  const hasDrawing = (at: number, from: 'me' | 'pupil') => {
    const message = p.chat[at]
    return message?.from === from && Boolean(message.drawing)
  }
  if (p.rewrite && p.chat[p.rewrite.source]?.from !== 'me') return false
  if (p.drawingQuestion !== undefined && !hasDrawing(p.drawingQuestion, 'pupil')) return false
  return p.chat.every((m, i) => {
    if (!('text' in m)) return true
    if (m.drawingPart && !(m.from === 'pupil' && m.drawing && m.drawingPart.source < i && hasDrawing(m.drawingPart.source, 'me'))) return false
    return (
      m.replyToDrawing === undefined ||
      (m.from === 'me' && m.replyToDrawing < i && (hasDrawing(m.replyToDrawing, 'me') || hasDrawing(m.replyToDrawing, 'pupil')))
    )
  })
})

const file = z.object({ app: z.literal('pupilo'), version: z.literal(1), pupil })

/**
 * The text of the file that carries one pupil to another browser: the notebook, the conversation and the exams taken.
 * The sealed exams stay out, so the file holds no answer key and no criterion; the next exam is written anew. The link
 * to a Pupilo Escola class stays out too: the copy is the student's own, and only the original reports to the class.
 */
export const exportPupil = ({ previous, escola, ...record }: PupilRecord): string =>
  JSON.stringify({ app: 'pupilo', version: 1, pupil: { ...record, sealed: null } })

export const fileName = (record: PupilRecord) => `pupilo-${record.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.json`

/** Reads an exported file. The pupil comes back under `id`, so importing never replaces one that is already here. `null` when the text is not a pupil file. */
export function importPupil(text: string, id: string): PupilRecord | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  const parsed = file.safeParse(data)
  if (!parsed.success) return null
  const record = parsed.data.pupil
  return { ...record, id: isExample(record) ? `exemplo-${id}` : id } as PupilRecord
}

export async function readPupilFile(file: Blob, id: string): Promise<PupilRecord | 'tooLarge' | 'unreadable' | 'notPupil'> {
  if (file.size > MAX_BYTES) return 'tooLarge'
  let text: string
  try {
    text = await file.text()
  } catch {
    return 'unreadable'
  }
  return importPupil(text, id) ?? 'notPupil'
}
