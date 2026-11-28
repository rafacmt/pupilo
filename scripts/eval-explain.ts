import type { Line } from '../lib/core/lines'
import { clean, type Fact, taught } from '../lib/core/notebook'
import { PREPARED } from '../lib/core/prepared'
import { teach } from '../lib/core/turn'
import { isReaction, onlyTaughtWords } from '../lib/core/vocabulary'

/**
 * Conversation check for the lesson replies. In each topic the user teaches several facts in one message and
 * then asks the pupil to explain them back more simply and to summarise. It counts which facts each reply
 * covers, how many sentences copy a fact word for word, and any sentence with an untaught word.
 */
const REQUESTS = ['Me explica de volta de forma mais simples então', 'Resume o que você sabe']

function score(lines: Line[], facts: Fact[], focus: number[]) {
  const statements = lines.filter((l) => !isReaction(l) && l.fact != null)
  const covered = focus.filter((n) => statements.some((l) => l.fact === n)).length
  const copied = statements.filter((l) => facts.some((f) => clean(f.text) === clean(l.text))).length
  const untaught = statements.filter((l) => !onlyTaughtWords(l.text, facts, '')).length
  return `${covered}/${focus.length} covered, ${copied}/${statements.length} copied, ${untaught} untaught`
}

const rows = await Promise.all(
  PREPARED.map(async (e) => {
    const lesson = e.teaching.slice(0, 2).join(' ')
    const first = await teach(e.topic, [], lesson, '', 1, 'curious')
    const facts = taught(first.notebook)
    const row: Record<string, string> = { topic: e.topic, 'lesson (repeat)': score(first.lines, facts, first.added) }
    for (const request of REQUESTS) {
      const reply = await teach(e.topic, first.notebook, request, first.lines.map((l) => l.text).join(' '), 2, 'curious')
      row[request] = score(
        reply.lines,
        facts,
        facts.map((f) => f.n),
      )
      console.log(`\n[${e.topic}] ${request}\n  ${reply.lines.map((l) => l.text).join(' ')}`)
    }
    console.log(`\n[${e.topic}] lesson\n  ${first.lines.map((l) => l.text).join(' ')}`)
    return row
  }),
)
console.table(rows)
