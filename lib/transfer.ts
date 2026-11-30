import { z } from 'zod'
import { GLASSES, MAX_STICKERS, STICKERS, TAB_SHAPES } from './achievements'
import { isDrawing } from './drawing'
import { COLORS, KNOWN, type PupilRecord } from './pupils'
import { isObscene } from './topic'

/** The largest file an import reads. The browser storage holds about 5 MB for every pupil together. */
export const MAX_BYTES = 2_000_000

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
const at = z.number().optional()
const message = z.union([
  z.object({
    from: z.enum(['me', 'pupil', 'noted', 'system']),
    text: z.string(),
    steps: z.array(z.string()).optional(),
    seconds: z.number().optional(),
    drawing: z.string().refine(isDrawing).optional(),
    at,
  }),
  z.object({ from: z.literal('question'), question, at }),
  z.object({
    from: z.literal('result'),
    results: z.array(z.boolean()),
    known: z.array(z.string()),
    rejected: z.array(z.string()).optional(),
    unknown: z.array(z.string()),
    at,
  }),
])
const guess = z.object({ text: z.string(), from: numbers })

// `satisfies` makes a field added to PupilRecord fail the type check here, instead of being dropped from the file without notice.
const pupil: z.ZodType<PupilRecord> = z.object({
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
  sealed: z.string().nullable(),
  score: z.number().int().nullable(),
  round: z.number().int().optional(),
  scores: numbers.optional(),
  examRounds: numbers.optional(),
  previous: z.array(z.string()).optional(),
  invited: z.boolean().optional(),
  corrected: z.number().int().optional(),
  doubts: z.array(z.string()),
  failed: z.array(question).optional(),
  context: z.object({ text: z.string().max(1000), facts: numbers }).optional(),
  // A source is shown as a link with its host name, so only a whole https address may come in.
  sources: z.array(z.object({ title: z.string(), url: z.url({ protocol: /^https$/ }), snippet: z.string() })).optional(),
  taughtTurns: z.number().int().optional(),
  visited: numbers.optional(),
  known: z.enum(KNOWN.map((k) => k.value)).optional(),
  offered: z.literal(true).optional(),
  unsent: z.object({ text: z.string(), pasted: z.number(), spoken: z.boolean() }).optional(),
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
} satisfies Record<keyof PupilRecord, z.ZodType>)

const file = z.object({ app: z.literal('pupilo'), version: z.literal(1), pupil })

/** The text of the file that carries one pupil to another browser. Sealed exams stay sealed, so they open only on the site that sealed them. */
export const exportPupil = (record: PupilRecord): string => JSON.stringify({ app: 'pupilo', version: 1, pupil: record })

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
  return parsed.success ? { ...parsed.data.pupil, id } : null
}
