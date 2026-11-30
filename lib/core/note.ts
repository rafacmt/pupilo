import { z } from 'zod'
import { inLocale, type Locale } from './locale'
import { ask } from './model'
import { applyEdits, type Change, clean, type Fact, numbered, taught } from './notebook'

const KINDS = { aula: 'lesson', pergunta: 'question', pedido: 'request', conversa: 'chat', aluno: 'self' } as const
const EDITS = { acrescentar: 'add', trocar: 'replace', remover: 'remove' } as const

/** What the user meant: teach, ask, ask the pupil to do something, ask about the pupil itself, or just talk. */
export type MessageKind = (typeof KINDS)[keyof typeof KINDS]
export type Note = Change & { kind: MessageKind }

const answer = z.object({
  fala: z.enum(['aula', 'pergunta', 'pedido', 'conversa', 'aluno']).describe('o que o professor quer com a fala'),
  operacoes: z.array(
    z.object({
      tipo: z.enum(['acrescentar', 'trocar', 'remover']),
      n: z.number().nullable().describe('número do fato a trocar ou remover'),
      texto: z.string().nullable().describe('texto do fato novo'),
      contradiz: z.number().nullable().describe('ao acrescentar: número de um fato antigo que diz o contrário'),
    }),
  ),
})

const NOTE = `Você mantém o caderno de um aluno que está aprendendo com um professor. O caderno é uma lista numerada de fatos sobre o tema.
Leia a fala do professor e devolva as operações que atualizam o caderno.

Regras:
1. Registre só o que a fala afirma, com as palavras do professor. Um fato por afirmação, em frase curta que se entende sozinha: troque "ela" ou "isso" pelo nome da coisa. Uma explicação ("X porque Y", "X, por isso Y") é uma afirmação só: a causa e o efeito ficam juntos no mesmo fato.
2. Nunca corrija, complete nem melhore uma afirmação, mesmo que você saiba que ela está errada. Você não sabe nada sobre o tema.
3. Não acrescente nada que a fala não diz.
4. Se o professor deixa claro que está corrigindo algo ("na verdade", "errei", "esquece o que eu disse"), use trocar ou remover.
5. Se a fala diz o contrário de um fato antigo sem avisar que é correção, use acrescentar e preencha "contradiz" com o número do fato antigo.
6. Uma confirmação ("sim", "isso mesmo", "exato") nunca vira fato: só o que o professor afirma com as palavras dele entra no caderno.
7. Cumprimento, elogio, pergunta, pedido, um "não" solto ou fala sem afirmação sobre o tema não viram fato: se a fala só tem isso, devolva a lista vazia. Uma frase negativa completa ("X não causa Y") é uma afirmação e entra no caderno.
8. Em "fala", diga o que o professor quer: "aula" se ensina ou corrige algo sobre o tema; "pergunta" se quer saber algo, com ou sem ponto de interrogação; "pedido" se pede que o aluno faça algo, como dar um exemplo, explicar com as palavras dele ou resumir o que sabe; "aluno" se pergunta sobre o próprio aluno e não sobre o tema: o que ele já sabe, o que ainda não sabe, o que entendeu, que dúvidas tem, como ele está; "conversa" se só cumprimenta, confirma, elogia ou comenta, sem afirmar nada sobre o tema. Se a fala ensina e também pergunta ou pede, escolha "pergunta" ou "pedido"; os fatos ensinados entram nas operações do mesmo jeito.`

/**
 * The note step: one model call reads the user's message, says what kind it is and returns the notebook edits,
 * which code applies. It never sees the pupil's own lines, so nothing the pupil said, an echo included, can be
 * confirmed into a fact. A confirmed guess is stored by code in `teach`, with the facts it came from.
 */
export async function note(topic: string, notebook: Fact[], message: string, locale: Locale = 'pt'): Promise<Note> {
  const { fala, operacoes } = await ask(
    answer,
    inLocale(NOTE, locale),
    `Tema: ${clean(topic)}\n\nCaderno:\n${numbered(taught(notebook))}\n\nFala do professor: ${clean(message)}`,
  )
  const edits = operacoes.map((o) => ({ kind: EDITS[o.tipo], n: o.n, text: o.texto }))
  return { ...applyEdits(notebook, edits), kind: KINDS[fala] }
}
