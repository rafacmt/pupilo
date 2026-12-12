import { writeFileSync } from 'node:fs'
import { answerOne } from '../lib/core/exam'
import { DONT_KNOW, spoken } from '../lib/core/lines'
import { metered, type Spend } from '../lib/core/model'
import { type Fact, type Guess, taught } from '../lib/core/notebook'
import { PREPARED, type PreparedExam } from '../lib/core/prepared'
import { teach } from '../lib/core/turn'
import { agreement, expected, type Pair, PERSONAS, type Persona, scriptFor } from './benchmark/personas'

/**
 * The benchmark with simulated students. Each scripted persona teaches a pupil through the app's own lesson turn,
 * the pupil takes the prepared exam, and the grades are compared with what the persona taught. It measures what a
 * session spends on the model and how far the exam score follows the teaching. Every student here is synthetic.
 * `--max-calls N` (600 by default) stops new sessions once model call attempts reach N.
 */
const args = process.argv.slice(2)
const maxCalls = args.length ? Number(args[1]) : 600
if (args.length && (args.length !== 2 || args[0] !== '--max-calls' || !/^\d+$/.test(args[1]) || !Number.isSafeInteger(maxCalls)))
  throw new Error('Usage: npm run benchmark -- [--max-calls N] (N must be a non-negative safe integer)')
const PARALLEL = 4
const OUT = 'experiments/benchmark-results.json'

const emptySpend = (): Spend => ({ calls: 0, inputTokens: 0, outputTokens: 0, usd: process.env.ANTHROPIC_API_KEY ? null : 0 })

async function session(persona: Persona, exam: PreparedExam, lesson: Spend, test: Spend) {
  const script = scriptFor(persona, exam)
  let notebook: Fact[] = []
  let last = ''
  let pending: Guess | null = null
  let turn = 0
  await metered(lesson, async () => {
    for (const message of script) {
      const result = await teach(exam.topic, notebook, message, last, turn + 1, 'curious', pending)
      if (result.move !== null && result.move !== 'chat') turn++
      notebook = result.notebook
      pending = result.lines.find((l) => l.guess)?.guess ?? null
      last = spoken(result.lines)
    }
  })
  const questions = await metered(test, async () => {
    const answered = []
    for (const [i, q] of exam.questions.entries()) {
      const { answer, right } = await answerOne(exam, notebook, i)
      answered.push({ id: q.id, expected: expected(persona, exam, q.id), right, abstained: answer === DONT_KNOW })
    }
    return answered
  })
  return {
    persona,
    topic: exam.topic,
    messages: script.length,
    facts: taught(notebook).length,
    score: questions.filter((q) => q.right).length,
    questions,
    lesson,
    test,
  }
}

type Session = Awaited<ReturnType<typeof session>>
const queue = PREPARED.flatMap((exam) => PERSONAS.map((persona) => ({ persona, exam })))
const sessions: Session[] = []
const failed: { persona: Persona; topic: string }[] = []
const attempts: Spend[] = []
const calls = () => attempts.reduce((sum, s) => sum + s.calls, 0)

await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (calls() < maxCalls) {
      const next = queue.shift()
      if (!next) return
      const lesson = emptySpend()
      const test = emptySpend()
      attempts.push(lesson, test)
      try {
        sessions.push(await session(next.persona, next.exam, lesson, test))
      } catch {
        failed.push({ persona: next.persona, topic: next.exam.topic })
      }
    }
  }),
)

const round = (value: number) => Math.round(value * 1000) / 1000
const mean = (values: number[], rounding = round) => (values.length ? rounding(values.reduce((a, b) => a + b, 0) / values.length) : null)
const pairs = sessions.flatMap((s) => s.questions.filter((q): q is typeof q & Pair => q.expected !== null))
const dollars = (list: Session[]) => {
  const values = list.map(({ lesson, test }) => (lesson.usd === null || test.usd === null ? null : lesson.usd + test.usd))
  return values.every((value) => value !== null) ? values : []
}
const cost = (list: Session[]) => ({
  sessions: list.length,
  calls: mean(list.map((s) => s.lesson.calls + s.test.calls)),
  inputTokens: mean(
    list.map((s) => s.lesson.inputTokens + s.test.inputTokens),
    Math.round,
  ),
  outputTokens: mean(
    list.map((s) => s.lesson.outputTokens + s.test.outputTokens),
    Math.round,
  ),
  usd: mean(dollars(list)),
})
const costs = dollars(sessions)
const summary = {
  perPersona: PERSONAS.map((persona) => {
    const list = sessions.filter((s) => s.persona === persona)
    const covered = list.flatMap((s) => s.questions.filter((q) => q.expected))
    return {
      persona,
      ...cost(list),
      score: mean(list.map((s) => s.score)),
      coveredRight: covered.length ? `${covered.filter((q) => q.right).length}/${covered.length}` : null,
    }
  }),
  perSession: cost(sessions),
  usdRange: costs.length ? [Math.min(...costs), Math.max(...costs)].map(round) : null,
  grader: agreement(pairs),
}

const totalCalls = calls()
writeFileSync(
  OUT,
  `${JSON.stringify({ synthetic: true, note: 'Scripted personas, no real students.', date: new Date().toISOString(), calls: totalCalls, skipped: queue.length, failed, summary, sessions }, null, 2)}\n`,
)
console.table(summary.perPersona)
console.log(summary.perSession, summary.usdRange, summary.grader)
console.log(`${sessions.length} sessions, ${totalCalls} model call attempts, ${failed.length} failed, ${queue.length} skipped. Written to ${OUT}.`)
