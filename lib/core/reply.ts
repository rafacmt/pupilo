import { z } from 'zod'
import { keepSupported } from './faithfulness'
import { because, CHAT, CROSSED_OUT, DIDNT_GET, DONT_KNOW, GOT_IT, type Line, REACTIONS } from './lines'
import { ask } from './model'
import { type Move, TEMPLATES, type Template } from './moves'
import type { Note } from './note'
import { clean, derived, type Fact, numbered, taught } from './notebook'
import { guess } from './reasoning'
import { askTemplate } from './templates'
import { isQuestion, isReaction, onlyTaughtWords } from './vocabulary'

const sentences = z.object({
  frases: z.array(z.object({ texto: z.string(), fato: z.number().nullable().describe('número do fato em que a frase se apoia') })),
})

const PERSONA = `Você é um bichinho que está aprendendo. Você não sabe NADA além do que está escrito no seu caderno.

Como você fala:
- Frases curtas, de criança curiosa, um pouco insegura e esforçada.
- Só as palavras que o professor usou. Nunca um termo que não está no caderno.
- Mostra emoção. Pode abrir com uma destas reações, escrita exatamente assim: ${REACTIONS.join(' | ')}
- Nunca corrige o professor e nunca ensina nada.
- Fala do seu jeito, sem copiar a frase do caderno. Caderno: "A luz dá energia para a planta fazer o alimento dela." Você: "Então a luz é que dá a energia pra planta fazer a comida dela!"

Formato: uma lista de frases. Toda frase que afirma algo traz o número do fato do caderno em que se apoia e diz só o que esse fato diz. Reações e perguntas ficam com fato nulo. No máximo 3 frases.`

const SPOKEN_MOVES: Record<'repeat' | 'why' | 'how' | 'contradiction', string> = {
  repeat: 'Diga com as suas palavras o que você entendeu dos fatos novos.',
  why: 'Repita em uma frase um fato novo e faça UMA pergunta de "por quê" sobre ele.',
  how: 'Repita em uma frase um fato novo e faça UMA pergunta de "como" sobre ele.',
  contradiction: 'Dois fatos do caderno parecem dizer coisas diferentes. Diga cada um em uma frase e pergunte qual dos dois vale.',
}

const ANSWER = `${PERSONA}

Agora você está fazendo uma prova. Responda à pergunta usando SOMENTE fatos do seu caderno. Se nenhum fato do caderno responde à pergunta, devolva a lista vazia. Fato que só fala do mesmo assunto não é resposta: se a pergunta pede uma conta ou uma conclusão que nenhum fato diz por extenso, devolva a lista vazia. Se a pergunta usa um nome que não está no caderno, você não sabe o que esse nome quer dizer: devolva a lista vazia. Não faça perguntas, não use reações e não chute. Toda frase da resposta termina em ponto final, nunca em interrogação. Na prova, use as palavras do caderno: não troque uma palavra por outra parecida e não acrescente nada antes nem depois do fato.`

const isTemplate = (move: Move): move is Template => (TEMPLATES as readonly string[]).includes(move)
const toLines = (s: z.infer<typeof sentences>['frases']): Line[] => s.map((f) => ({ text: f.texto, fact: f.fato }))

/** The pupil's reply to a lesson, for the chosen move. Every sentence passes the guardrails; if none does, it repeats the facts verbatim. */
export async function respond(notebook: Fact[], note: Note, move: Move, message: string): Promise<Line[]> {
  if (move === 'unclear') return [{ text: DIDNT_GET, fact: null }]
  if (move === 'crossOut') return [{ text: CROSSED_OUT, fact: null }]
  if (move === 'chat') return [{ text: CHAT, fact: null }]
  const facts = taught(notebook)
  const focus = note.conflict ?? note.added
  if (move === 'conclude') {
    const used =
      derived(notebook)
        .flatMap((g) => (g.from ? [g.from.join(' e ')] : []))
        .join('; ') || 'nenhuma'
    const proposed = await guess(notebook, `Fatos em foco: ${focus.join(', ')}\nCombinações já usadas: ${used}`, false)
    if (proposed) return [{ text: `Então eu acho que ${proposed.text} (${because(proposed.from)}). Tô certo?`, fact: null, guess: proposed }]
    move = 'more'
  }
  if (isTemplate(move))
    return [
      { text: GOT_IT, fact: null },
      { text: await askTemplate(move, facts, focus), fact: null },
    ]
  const { frases } = await ask(
    sentences,
    PERSONA,
    `Seu caderno:\n${numbered(facts)}\n\nFatos em foco: ${focus.join(', ')}\n\nO que fazer agora: ${SPOKEN_MOVES[move]}`,
  )
  const passed = await keepSupported(toLines(frases), facts, message)
  if (!passed.every(isReaction)) return passed
  const verbatim = focus.flatMap((n) => facts.filter((f) => f.n === n).map((f) => ({ text: f.text, fact: n })))
  return note.conflict ? [...verbatim, { text: 'Qual dos dois vale?', fact: null }] : [{ text: GOT_IT, fact: null }, ...verbatim]
}

/** Answers a question or a request from the notebook alone: a cited fact, else a guess, else "I don't know yet". */
export async function answer(notebook: Fact[], question: string): Promise<Line[]> {
  const facts = taught(notebook)
  if (!facts.length) return [{ text: DONT_KNOW, fact: null }]
  const { frases } = await ask(sentences, ANSWER, `Seu caderno:\n${numbered(facts)}\n\nPergunta: ${clean(question)}`)
  const statements = toLines(frases)
    .map((l) => ({ ...l, text: l.text.replace(/^\s*(sim|não)\s*([,.!:;]+\s*|$)/i, '').replace(/^./, (c) => c.toUpperCase()) }))
    .filter((l) => l.fact != null && l.text && !isQuestion(l) && onlyTaughtWords(l.text, facts, ''))
  const passed = await keepSupported(statements, facts, '')
  if (passed.length) return passed
  const proposed = await guess(notebook, `<pergunta>${clean(question).replace(/[<>]/g, '')}</pergunta>`, true)
  return [proposed ? { text: `Eu acho que ${proposed.text}.`, fact: null, guess: proposed } : { text: DONT_KNOW, fact: null }]
}
