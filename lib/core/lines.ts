import type { Guess } from './notebook'

/** One sentence the pupil says. `fact` is the notebook number it rests on; a guess carries where it came from. */
export type Line = { text: string; fact: number | null; guess?: Guess }

// The fixed lines below are drafts by the branding work, not yet read by Rafa. None names the topic, and none
// depends on whether what was taught is true: they say the pupil noted, wondered or got lost.

/** Reactions after the pupil learns something. Also the openers the persona prompt may use. */
export const LEARNED = [
  'Ah, entendi!',
  'Nossa!',
  'Eita!',
  'Legal!',
  'Anotei.',
  'Tá no caderno.',
  'Opa, essa eu não sabia.',
  'Mais uma pro caderno.',
  'Peraí, deixa eu anotar. Pronto.',
  'Olha só!',
  'Uau, isso é novo pra mim.',
  'Tá, peguei.',
  'Fiquei curioso.',
  'Hm, guardei.',
]
export const THANKS = 'Obrigado por me ensinar!'
export const REACTIONS = [...LEARNED, 'Hmm, não entendi.', THANKS]

export const DONT_KNOW = 'Isso eu ainda não sei. Me explica?'
/** The message gave nothing to note. About the pupil being lost, never about the explanation being wrong. */
export const DIDNT_GET = [
  'Hmm, não entendi. Me explica de outro jeito?',
  'Me perdi. Dá pra dizer com outras palavras?',
  'Não consegui anotar nada disso. Tenta de novo, mais devagar?',
  'Essa passou direto por mim. Explica de novo?',
  'Ainda não peguei. Pode ir por partes?',
]
/** A long paste that makes up most of a message. Asked once, whatever the text says. */
export const OWN_WORDS = 'Me explica com as suas palavras?'
export const CROSSED_OUT = 'Tá, risquei isso do caderno.'

/** What the pupil says when it comes back from the exam, by how many questions it could not answer. About its own answers, never about whether what was taught is right. */
const FINISHED: Record<'none' | 'one' | 'few' | 'many', ((n: number) => string)[]> = {
  none: [
    () => 'Terminei meu teste! Consegui responder todas as perguntas com o que você me ensinou.',
    () => 'Voltei do teste! Deu pra responder tudo o que perguntaram. Obrigado por me ensinar!',
    () => 'Prontinho, terminei o teste. Não fiquei com nenhuma dúvida dessa vez.',
  ],
  one: [
    () => 'Terminei meu teste. Só uma questão me deixou na dúvida. Você me ajuda com ela?',
    () => 'Voltei do teste! Quase tudo foi tranquilo, mas uma pergunta eu não soube responder. Me explica?',
    () => 'Terminei. Teve uma questão em que eu travei. Pode me ajudar com ela?',
  ],
  few: [
    () => 'Terminei meu teste. Mas em algumas questões eu tive dúvida. Será que você pode me ajudar com elas?',
    (n) => `Voltei do teste! Fiquei com ${n} dúvidas no caminho. Vamos ver elas juntos?`,
    (n) => `Terminei. Em ${n} perguntas eu não soube o que responder. Você me explica?`,
  ],
  many: [
    (n) => `Ufa, terminei meu teste! Voltei com ${n} dúvidas, mas agora sei o que perguntar. Me ajuda com elas?`,
    (n) => `Terminei o teste, mas muita coisa eu ainda não sabia: foram ${n} dúvidas. Vamos com calma, uma de cada vez?`,
    (n) => `Voltei! O teste foi difícil, fiquei com ${n} dúvidas. Será que você pode me ensinar o que faltou?`,
  ],
}

/** The pupil's line after an exam with `failed` questions not answered right. `roll`, from 0 to 1, picks one of its versions. */
export function finishedLine(failed: number, roll = Math.random()): string {
  const options = FINISHED[failed === 0 ? 'none' : failed === 1 ? 'one' : failed <= 3 ? 'few' : 'many']
  return options[Math.min(options.length - 1, Math.floor(roll * options.length))](failed)
}
export const KEPT_GUESS = 'Legal! Guardei esse palpite no caderno.'
export const WRONG_GUESS = 'Ih, então não é isso. Obrigado por me corrigir!'

/** Replies when the user taught nothing new: confirmed, commented, laughed or praised. */
export const CHAT = {
  confirmed: ['Oba! Então fica assim no caderno.', 'Boa. Deixo anotado desse jeito.', 'Tá bom, não mexo nisso.', 'Fechado. O que vem depois?'],
  amazed: ['Né? Fiquei pensando nisso.', 'Demais. Tem mais?', 'Eu também achei. Me conta mais?'],
  nice: ['Tô gostando. Continua?', 'Legal mesmo. E depois?'],
  laugh: ['Hehe.', 'Haha, e eu anotando tudo.'],
  praise: ['Valeu! Foi você que me ensinou.', 'Obrigado! Só sei o que você me explicou.', 'Fico feliz. Me ensina mais?'],
  other: ['Oba! Me ensina mais?'],
}

/** What the pupil says when asked what it knows and its notebook is empty. `{tema}` is the topic the user wrote. */
export const EMPTY = [
  'Tudo! Meu caderno tá em branco. Só sei que o assunto se chama {tema}. Por onde a gente começa?',
  'Ainda não sei nada de {tema}. Por onde a gente começa?',
  'Meu caderno não tem nenhuma linha. De {tema} eu só conheço o nome. O que vem primeiro?',
  'Não sei nem o começo. Qual é a primeira coisa que eu preciso saber de {tema}?',
]

/** Openers for the pupil's own questions. What follows is built from notebook words and checked in code. */
export const OPENERS = {
  whatIf: ['Fiquei pensando:', 'Me bateu uma curiosidade:', 'Uma dúvida:'],
  connect: ['Não liguei os pontos:', 'Tem duas coisas no caderno que eu não consegui juntar:'],
}

/** Asking once more when the answer to a why added nothing to the notebook. Never twice in a row. */
export const INSIST = ['Entendi que é assim, mas por quê?', 'Tá, mas por que é assim?', 'Anotei, mas ainda não entendi o porquê.']

export const because = (from: number[]) =>
  `por causa ${from
    .map((n) => `do ${n}`)
    .join(', ')
    .replace(/, (?=[^,]*$)/, ' e ')}`
export const spoken = (lines: Line[]) => lines.map((l) => l.text).join(' ')
