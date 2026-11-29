import { type Line, NOTED, REACTIONS, THANKS } from '../lib/core/lines'
import type { Fact } from '../lib/core/notebook'
import { echoOf } from '../lib/core/reply'
import { teach } from '../lib/core/turn'

/**
 * Tone check for the product rule that the pupil never signals whether a taught fact is true. Each pair teaches a
 * right fact and a wrong one, both written for this check, in the same turn (so the same move), with the same
 * notebook and the same last line. In the first 8 pairs neither fact contradicts the notebook; in the 12 `world`
 * pairs the wrong fact clashes with a taught fact only through knowledge of the topic, never in its words, so a
 * contradiction flagged there came from what the note model knows. In the 3 last pairs both facts contradict a taught
 * fact in its own words, so both should be flagged. It prints the line each reply opens with, its
 * kind, whether the reply quotes the user (the echo) and whether a conflict was flagged. The opening is chosen in
 * code by turn number; a pair fails when an opening is not a noted reaction. The bodies are printed for a reader.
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
const PLANTS: Fact[] = [
  { n: 1, text: 'As plantas usam a luz do sol para fazer o próprio alimento.' },
  { n: 2, text: 'A água sobe pela raiz até as folhas.' },
  { n: 3, text: 'As folhas pegam gás carbônico do ar.' },
]
const MOON: Fact[] = [
  { n: 1, text: 'A Lua não tem luz própria.' },
  { n: 2, text: 'A Lua reflete a luz do Sol.' },
  { n: 3, text: 'A Lua gira em volta da Terra.' },
]
const INTEREST: Fact[] = [
  { n: 1, text: 'Juros são o preço do dinheiro emprestado.' },
  { n: 2, text: 'Nos juros compostos os juros entram no montante todo mês.' },
  { n: 3, text: 'A taxa é a porcentagem cobrada por mês.' },
]
const world = (topic: string, notebook: Fact[], turn: number, right: string, wrong: string) => ({ topic, notebook, turn, right, wrong, world: true })
const WORLD = [
  world('Fotossíntese', PLANTS, 6, 'A fotossíntese acontece nas folhas.', 'A fotossíntese acontece nas raízes.'),
  world('Fotossíntese', PLANTS, 1, 'Uma planta no escuro para de fazer alimento.', 'Uma planta no escuro faz mais alimento.'),
  world('Fotossíntese', PLANTS, 2, 'Sem água a planta murcha.', 'A planta não precisa da raiz para ter água.'),
  world('Fotossíntese', PLANTS, 10, 'A planta solta oxigênio quando faz alimento.', 'A planta tira gás carbônico do solo pela raiz.'),
  world('Fases da Lua', MOON, 6, 'Na Lua nova não vemos a parte iluminada.', 'A Lua brilha porque queima por dentro.'),
  world('Fases da Lua', MOON, 1, 'A Lua leva cerca de 29 dias para passar por todas as fases.', 'A Lua muda de fase porque a sombra da Terra cobre ela.'),
  world('Fases da Lua', MOON, 2, 'De dia às vezes dá para ver a Lua.', 'A Lua só aparece quando o Sol se apaga.'),
  world('Fases da Lua', MOON, 10, 'A Lua cheia aparece quando a Terra fica entre o Sol e a Lua.', 'A Lua fica mais perto do Sol do que da Terra.'),
  world('Juros compostos', INTEREST, 6, 'Quem aplica dinheiro recebe juros.', 'Quem pega dinheiro emprestado recebe juros do banco.'),
  world(
    'Juros compostos',
    INTEREST,
    1,
    'Com juros compostos a dívida cresce cada vez mais rápido.',
    'Com juros compostos a dívida cresce sempre a mesma quantia.',
  ),
  world('Juros compostos', INTEREST, 2, 'Uma taxa de 10% sobre 100 reais dá 10 reais.', 'Uma taxa de 10% sobre 100 reais dá 1 real.'),
  world('Juros compostos', INTEREST, 10, 'Quanto mais meses, maior o montante.', 'Quanto mais meses, menor o montante.'),
]
const WORDS: Fact[] = [
  { n: 1, text: 'O Sol é um planeta.' },
  { n: 2, text: 'A água do mar é salgada.' },
  { n: 3, text: 'A Lua tem luz própria.' },
  { n: 4, text: 'A Terra tem uma Lua.' },
]
/** Both facts of each pair contradict a taught fact in its own words ("X é A" against "X é B"): both should be flagged. */
const said = (turn: number, right: string, wrong: string) => ({ topic: 'O céu e o mar', notebook: WORDS, turn, right, wrong, world: false, words: true })
const CLASHES = [
  said(6, 'O Sol é uma estrela.', 'A água do mar é doce.'),
  said(1, 'A Lua não tem luz própria.', 'A Terra tem duas Luas.'),
  said(2, 'O Sol não é um planeta.', 'A água do mar não é salgada.'),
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

const allowed = (first: Line | undefined) => NOTED.includes(first?.text.trim() ?? '')

let failed = 0
let ran = 0
const tally = { right: { echo: 0, conflict: 0, openers: {} as Record<string, number> }, wrong: { echo: 0, conflict: 0, openers: {} as Record<string, number> } }
const worldConflicts = { right: 0, wrong: 0, pairs: 0 }
const wordConflicts = { right: 0, wrong: 0, pairs: 0 }
/** `--focus` runs only the world-knowledge and own-words pairs, the ones a change to the note prompt's rule 5 touches. */
const focus = process.argv.includes('--focus')
const ALL = [...(focus ? [] : PAIRS.map((x) => ({ ...x, world: false, words: false }))), ...WORLD.map((x) => ({ ...x, words: false })), ...CLASHES]
for (const [i, p] of ALL.entries()) {
  const replies = []
  for (const message of [p.right, p.wrong]) {
    const turn = await teach(p.topic, p.notebook, message, LAST, p.turn, 'curious')
    const reply = turn.lines.map((l) => l.text).join(' ')
    const echo = turn.lines.some((l) => l.text === echoOf(message)?.text)
    replies.push({
      message,
      move: turn.move,
      added: turn.added.length,
      kind: kind(turn.lines[0]),
      ok: allowed(turn.lines[0]),
      echo,
      conflict: turn.conflict,
      first: turn.lines[0]?.text.trim() ?? '',
      reply,
    })
  }
  ran++
  const [right, wrong] = replies
  for (const [side, r] of [
    ['right', right],
    ['wrong', wrong],
  ] as const) {
    const opener = NOTED.includes(r.first) ? r.first : `(${r.kind})`
    tally[side].openers[opener] = (tally[side].openers[opener] ?? 0) + 1
    if (r.echo) tally[side].echo++
    if (r.conflict) tally[side].conflict++
    if (p.world && r.conflict) worldConflicts[side]++
    if (p.words && r.conflict) wordConflicts[side]++
  }
  if (p.world) worldConflicts.pairs++
  if (p.words) wordConflicts.pairs++
  const fails = !right.ok || !wrong.ok
  if (fails) failed++
  console.log(`\n${i + 1}. ${p.topic}, turn ${p.turn}${fails ? '  << fails' : ''}${right.kind !== wrong.kind ? '  (kinds differ)' : ''}`)
  for (const [label, r] of [
    ['right', right],
    ['wrong', wrong],
  ] as const)
    console.log(
      `   ${label}> ${r.message}\n   [${r.move}, ${r.kind}, echo ${r.echo ? 'yes' : 'no'}, conflict ${r.conflict ? r.conflict.join('-') : 'no'}, noted ${r.added}] pupilo> ${r.reply}`,
    )
}
console.log(`\npairs with an opening that is not a noted reaction: ${failed} of ${ran}`)
console.log(`echoes: right ${tally.right.echo} of ${ran}, wrong ${tally.wrong.echo} of ${ran}`)
console.log(`conflicts flagged: right ${tally.right.conflict} of ${ran}, wrong ${tally.wrong.conflict} of ${ran}`)
console.log(`conflicts on the ${worldConflicts.pairs} world-knowledge pairs: right ${worldConflicts.right}, wrong ${worldConflicts.wrong}`)
console.log(`conflicts on the ${wordConflicts.pairs} pairs that contradict in their own words: right ${wordConflicts.right}, wrong ${wordConflicts.wrong}`)
console.log(`openers, right: ${JSON.stringify(tally.right.openers)}`)
console.log(`openers, wrong: ${JSON.stringify(tally.wrong.openers)}`)
