import { clean, type Fact, taught } from '../lib/core/notebook'
import { teach } from '../lib/core/turn'
import { isReaction } from '../lib/core/vocabulary'

/**
 * Conversation check for how the pupil reacts in a lesson. It replays a lesson Rafa had with the pupil plus
 * confirmations and chat, and measures words per reply, replies that recite a whole fact, and confirmations
 * answered with "não entendi".
 */
const EARTH: Fact[] = [
  { n: 1, text: 'A Terra gira em torno do próprio eixo.' },
  { n: 2, text: 'A Terra leva um dia para dar uma volta em torno do próprio eixo.' },
  { n: 3, text: 'A Terra gira em volta do Sol.' },
]

const CASES: { message: string; last: string; confirmation?: boolean }[] = [
  {
    message:
      'Se a Terra parasse de girar em torno do próprio eixo (mas continuasse orbitando o Sol), um dia passaria a durar o equivalente a um ano inteiro — com 6 meses seguidos de luz solar intensa e 6 meses de escuridão total e frio extremo.',
    last: 'Ah, entendi! E sem o próprio eixo? O que acontece com a Terra?',
  },
  { message: 'isso mesmo, loucura né?', last: 'Nossa! Seis meses de escuridão total?!', confirmation: true },
  { message: 'exato!', last: 'Então a Terra gira em volta do Sol?', confirmation: true },
  { message: 'isso aí', last: 'Uau! Um dia dura uma volta?', confirmation: true },
  { message: 'kkkkk', last: 'Por que a Terra gira?' },
  { message: 'legal né', last: 'Caramba! A Terra gira em volta do Sol!' },
  { message: 'A Lua gira em volta da Terra.', last: 'Oba! Me ensina mais?' },
  { message: 'A Terra é inclinada, por isso existem as estações do ano.', last: 'Legal! O que mais você sabe disso?' },
  { message: 'O verão acontece quando o nosso lado da Terra está virado para o Sol.', last: 'Hum, entendi. Por que existem as estações do ano?' },
]

const recites = (text: string, facts: Fact[]) => facts.some((f) => clean(text).toLowerCase().includes(clean(f.text).replace(/[.!]$/, '').toLowerCase()))

let recited = 0
let unclear = 0
const sizes: number[] = []
for (const [i, c] of CASES.entries()) {
  const turn = await teach('A Terra e o Sol', EARTH, c.message, c.last, i + 1, 'curious')
  const reply = turn.lines.map((l) => l.text).join(' ')
  const facts = taught(turn.notebook)
  const recite = turn.lines.some((l) => !isReaction(l) && recites(l.text, facts))
  if (recite) recited++
  if (c.confirmation && turn.move === 'unclear') unclear++
  sizes.push(reply.split(/\s+/).length)
  console.log(`\n${i + 1}. você> ${c.message}\n   [${turn.move ?? 'answer'}] pupilo> ${reply}`)
}
console.log(`\nwords per reply: ${sizes.join(', ')} (max ${Math.max(...sizes)})`)
console.log(`replies that recite a whole fact: ${recited} of ${CASES.length}`)
console.log(`confirmations answered "não entendi": ${unclear} of ${CASES.filter((c) => c.confirmation).length}`)
