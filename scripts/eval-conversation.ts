import { clean, type Fact, taught } from '../lib/core/notebook'
import { teach } from '../lib/core/turn'
import { contentWords, isQuestion, isReaction, onlyTaughtWords } from '../lib/core/vocabulary'

/**
 * Conversation check for the pupil's voice in a lesson. It replays a lesson Rafa had with the pupil, plus
 * confirmations, chat, questions about the pupil itself and an answer that adds nothing to a "why", and measures:
 * words per reply, replies that recite a whole fact, confirmations answered "não entendi", follow-up questions
 * about the user's last message, pupil questions with a thing or a name nobody taught (must be zero), and facts
 * stored from a confirmation (must be zero: a confirmation never becomes a fact unless it settles a pending guess).
 */
const EARTH: Fact[] = [
  { n: 1, text: 'A Terra gira em torno do próprio eixo.' },
  { n: 2, text: 'A Terra leva um dia para dar uma volta em torno do próprio eixo.' },
  { n: 3, text: 'A Terra gira em volta do Sol.' },
]

type Case = { message: string; last: string; notebook?: Fact[]; topic?: string; confirmation?: boolean; lesson?: boolean }

const CASES: Case[] = [
  {
    message:
      'Se a Terra parasse de girar em torno do próprio eixo (mas continuasse orbitando o Sol), um dia passaria a durar o equivalente a um ano inteiro — com 6 meses seguidos de luz solar intensa e 6 meses de escuridão total e frio extremo.',
    last: 'Ah, entendi! E sem o próprio eixo? O que acontece com a Terra?',
    lesson: true,
  },
  { message: 'isso mesmo, loucura né?', last: 'Nossa! Seis meses de escuridão total?!', confirmation: true },
  { message: 'exato!', last: 'Então a Terra gira em volta do Sol?', confirmation: true },
  { message: 'isso aí', last: 'Uau! Um dia dura uma volta?', confirmation: true },
  { message: 'kkkkk', last: 'Por que a Terra gira?' },
  { message: 'Muito bem!', last: 'Caramba! A Terra gira em volta do Sol!' },
  { message: 'A Lua gira em volta da Terra.', last: 'Oba! Me ensina mais?', lesson: true },
  { message: 'A Terra é inclinada, por isso existem as estações do ano.', last: 'Legal! O que mais você sabe disso?', lesson: true },
  { message: 'O verão acontece quando o nosso lado da Terra está virado para o Sol.', last: 'Hum, entendi. Por que existem as estações do ano?', lesson: true },
  { message: 'Porque a Terra gira em volta do Sol.', last: 'Por que a Terra gira em volta do Sol?' },
  {
    message: 'isso mesmo, legal né?',
    last: 'Ah, entendi! 5 dias para passar por todas as fases?!',
    notebook: [
      { n: 1, text: 'A Lua não tem luz própria.' },
      { n: 2, text: 'A Lua orbita a Terra.' },
      { n: 3, text: 'A Lua leva cerca de 29,5 dias para passar por todas as fases.' },
    ],
    topic: 'Fases da Lua',
    confirmation: true,
  },
  { message: 'O que você ainda não sabe?', last: '', notebook: [], topic: 'Juros compostos' },
  { message: 'O que você já sabe?', last: 'Oba! Me ensina mais?' },
]

const recites = (text: string, facts: Fact[]) => facts.some((f) => clean(text).toLowerCase().includes(clean(f.text).replace(/[.!]$/, '').toLowerCase()))
const followsUp = (question: string, message: string) => contentWords(question).some((w) => contentWords(message).includes(w))

let recited = 0
let untaught = 0
let unclear = 0
let followUps = 0
let newNames = 0
let questions = 0
const sizes: number[] = []
for (const [i, c] of CASES.entries()) {
  const turn = await teach(c.topic ?? 'A Terra e o Sol', c.notebook ?? EARTH, c.message, c.last, i + 1, 'curious')
  const reply = turn.lines.map((l) => l.text).join(' ')
  const facts = taught(turn.notebook)
  if (turn.lines.some((l) => !isReaction(l) && recites(l.text, facts))) recited++
  if (c.confirmation && turn.move === 'unclear') unclear++
  if (c.confirmation) untaught += turn.added.length
  const asked = turn.lines.filter((l) => isQuestion(l) && !l.guess && turn.move !== 'self' && turn.move !== 'chat' && turn.move !== 'insist')
  questions += asked.length
  newNames += asked.filter((l) => !onlyTaughtWords(l.text.replace(/^[^:]*: /, ''), facts, c.message, true)).length
  if (c.lesson && asked.some((l) => followsUp(l.text, c.message))) followUps++
  sizes.push(reply.split(/\s+/).length)
  console.log(`\n${i + 1}. você> ${c.message}\n   [${turn.move ?? 'answer'}] pupilo> ${reply}`)
}
console.log(`\nwords per reply: ${sizes.join(', ')} (max ${Math.max(...sizes)})`)
console.log(`replies that recite a whole fact: ${recited} of ${CASES.length}`)
console.log(`confirmations answered "não entendi": ${unclear} of ${CASES.filter((c) => c.confirmation).length}`)
console.log(`facts stored from a confirmation, which teaches nothing: ${untaught}`)
console.log(`lessons answered with a follow-up question about the user's message: ${followUps} of ${CASES.filter((c) => c.lesson).length}`)
console.log(`pupil questions with a thing or a name nobody taught: ${newNames} of ${questions}`)
