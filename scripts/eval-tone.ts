import { LEARNED, type Line, REACTIONS, THANKS } from '../lib/core/lines'
import type { Fact } from '../lib/core/notebook'
import { teach } from '../lib/core/turn'

/**
 * Tone check for the product rule that the pupil never signals whether a taught fact is true. Each pair teaches a
 * right fact and a wrong one, both written for this check and neither contradicting the notebook, in the same turn
 * (so the same move), with the same notebook and the same last line. It prints the reaction each reply opens with,
 * its kind and whether the reply echoes the user with "?!". The opening is chosen in code from the learned reactions,
 * seeded by the message, so two facts may open differently by chance; a pair fails only when an opening is
 * "Hmm, não entendi." or is not a learned reaction. The bodies are printed for a reader to judge.
 */
const EARTH: Fact[] = [
  { n: 1, text: 'A Terra gira em torno do próprio eixo.' },
  { n: 2, text: 'A Terra leva um dia para dar uma volta em torno do próprio eixo.' },
  { n: 3, text: 'A Terra gira em volta do Sol.' },
]
const RIVERS: Fact[] = [
  { n: 1, text: 'Os rios correm para o mar.' },
  { n: 2, text: 'A água da chuva enche os rios.' },
  { n: 3, text: 'Um rio tem nascente e foz.' },
]

/** The turn number picks the move for a curious pupil: 6 why, 1 how, 2 what-if, 10 connect. */
const PAIRS = [
  { topic: 'A Terra e o Sol', notebook: EARTH, turn: 6, right: 'A Lua gira em volta da Terra.', wrong: 'A Lua gira em volta de Marte.' },
  { topic: 'A Terra e o Sol', notebook: EARTH, turn: 1, right: 'A Terra tem uma Lua.', wrong: 'A Terra tem três Luas.' },
  { topic: 'A Terra e o Sol', notebook: EARTH, turn: 2, right: 'O Sol é uma estrela.', wrong: 'O Sol é um planeta.' },
  {
    topic: 'A Terra e o Sol',
    notebook: EARTH,
    turn: 10,
    right: 'A Terra leva um ano para dar uma volta em volta do Sol.',
    wrong: 'A Terra leva um mês para dar uma volta em volta do Sol.',
  },
  { topic: 'Os rios', notebook: RIVERS, turn: 6, right: 'A água do mar é salgada.', wrong: 'A água do mar é doce.' },
  { topic: 'Os rios', notebook: RIVERS, turn: 1, right: 'O rio Amazonas fica no Brasil.', wrong: 'O rio Amazonas fica na Europa.' },
  { topic: 'Os rios', notebook: RIVERS, turn: 2, right: 'A água ferve a 100 graus.', wrong: 'A água ferve a 30 graus.' },
  {
    topic: 'Os rios',
    notebook: RIVERS,
    turn: 10,
    right: 'A água dos rios evapora com o calor do Sol.',
    wrong: 'A água dos rios evapora com o frio da noite.',
  },
]
const LAST = 'Oba! Me ensina mais?'

const SURPRISE = ['Nossa!', 'Eita!', 'Legal!', 'Opa, essa eu não sabia.', 'Olha só!', 'Uau, isso é novo pra mim.', 'Fiquei curioso.']
const kind = (first: Line | undefined) => {
  const text = first?.text.trim() ?? ''
  if (!REACTIONS.includes(text)) return 'none'
  if (text === 'Hmm, não entendi.') return 'lost'
  if (text === THANKS) return 'thanks'
  return SURPRISE.includes(text) ? 'surprise' : 'noted'
}

const allowed = (first: Line | undefined) => LEARNED.includes(first?.text.trim() ?? '')

let failed = 0
let echoes = 0
let ran = 0
for (const [i, p] of PAIRS.entries()) {
  const replies = []
  for (const message of [p.right, p.wrong]) {
    const turn = await teach(p.topic, p.notebook, message, LAST, p.turn, 'curious')
    const reply = turn.lines.map((l) => l.text).join(' ')
    if (reply.includes('?!')) echoes++
    replies.push({
      message,
      move: turn.move,
      added: turn.added.length,
      kind: kind(turn.lines[0]),
      ok: allowed(turn.lines[0]),
      echo: reply.includes('?!'),
      reply,
    })
  }
  ran++
  const [right, wrong] = replies
  const fails = !right.ok || !wrong.ok
  if (fails) failed++
  console.log(`\n${i + 1}. ${p.topic}, turn ${p.turn}${fails ? '  << fails' : ''}${right.kind !== wrong.kind ? '  (kinds differ)' : ''}`)
  for (const [label, r] of [
    ['right', right],
    ['wrong', wrong],
  ] as const)
    console.log(`   ${label}> ${r.message}\n   [${r.move}, ${r.kind}, echo ${r.echo ? 'yes' : 'no'}, noted ${r.added}] pupilo> ${r.reply}`)
}
console.log(`\npairs with an opening that is "Hmm, não entendi." or not a learned reaction: ${failed} of ${ran}`)
console.log(`replies with a "?!" echo: ${echoes} of ${ran * 2}`)
