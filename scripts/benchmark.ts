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
 * `--max-calls N` (600 by default) stops new sessions once the model calls pass N.
 */
const flag = process.argv.indexOf('--max-calls')
const maxCalls = flag < 0 ? 600 : Number(process.argv[flag + 1])
const PARALLEL = 4
const OUT = 'experiments/benchmark-results.json'

async function session(persona: Persona, exam: PreparedExam) {
  const lesson: Spend = { calls: 0, inputTokens: 0, outputTokens: 0, usd: 0 }
  const test: Spend = { calls: 0, inputTokens: 0, outputTokens: 0, usd: 0 }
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
const calls = () => sessions.reduce((sum, s) => sum + s.lesson.calls + s.test.calls, 0)

await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    for (let next = queue.shift(); next && calls() < maxCalls; next = queue.shift()) {
      try {
        sessions.push(await session(next.persona, next.exam))
      } catch {
        failed.push({ persona: next.persona, topic: next.exam.topic })
      }
    }
  }),
)

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0)
const round = (value: number) => Math.round(value * 1000) / 1000
const pairs = sessions.flatMap((s) => s.questions.filter((q): q is typeof q & Pair => q.expected !== null))
const cost = (list: Session[]) => ({
  sessions: list.length,
  calls: round(mean(list.map((s) => s.lesson.calls + s.test.calls))),
  inputTokens: Math.round(mean(list.map((s) => s.lesson.inputTokens + s.test.inputTokens))),
  outputTokens: Math.round(mean(list.map((s) => s.lesson.outputTokens + s.test.outputTokens))),
  usd: round(mean(list.map((s) => s.lesson.usd + s.test.usd))),
})
const summary = {
  perPersona: PERSONAS.map((persona) => {
    const list = sessions.filter((s) => s.persona === persona)
    const covered = list.flatMap((s) => s.questions.filter((q) => q.expected))
    return { persona, ...cost(list), score: round(mean(list.map((s) => s.score))), coveredRight: `${covered.filter((q) => q.right).length}/${covered.length}` }
  }),
  perSession: cost(sessions),
  usdRange: [Math.min(...sessions.map((s) => s.lesson.usd + s.test.usd)), Math.max(...sessions.map((s) => s.lesson.usd + s.test.usd))].map(round),
  grader: agreement(pairs),
}

writeFileSync(
  OUT,
  `${JSON.stringify({ synthetic: true, note: 'Scripted personas, no real students.', date: new Date().toISOString(), skipped: queue.length, failed, summary, sessions }, null, 2)}\n`,
)
console.table(summary.perPersona)
console.log(summary.perSession, summary.usdRange, summary.grader)
console.log(`${sessions.length} sessions, ${calls()} model calls, ${failed.length} failed, ${queue.length} skipped. Written to ${OUT}.`)
