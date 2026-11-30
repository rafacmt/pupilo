import type { Locale } from './locale'
import type { Guess } from './notebook'

/** One sentence the pupil says. `fact` is the notebook number it rests on; a guess carries where it came from. */
export type Line = { text: string; fact: number | null; guess?: Guess }

// The fixed lines below are drafts by the branding work, not yet read by Rafa. None names the topic, and none
// depends on whether what was taught is true: they say the pupil noted, wondered or got lost.

/** Reactions the persona prompt may use. No lesson reply opens with these any more: see `NOTED`. */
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

/**
 * The lines a lesson reply opens with, all of one energy: the pupil noted something. No surprise line, so a wrong
 * fact and a right one get the same kind of opening. Picked by the turn number, never by what was said.
 */
export const NOTED = [
  'Anotei.',
  'Tá no caderno.',
  'Guardei aqui.',
  'Peraí, deixa eu anotar. Pronto.',
  'Tá, peguei.',
  'Pronto, anotado.',
  'Escrevi no caderno.',
  'Tá anotado.',
]

/** The reactions the persona prompt names. Kept as they were so the prompt does not change. */
export const PROMPT_REACTIONS = [...LEARNED, 'Hmm, não entendi.', THANKS]
/** Every reaction a model line may carry; all are stripped from lesson replies, whose opening comes from code. */
export const REACTIONS = [...PROMPT_REACTIONS, ...NOTED.filter((n) => !PROMPT_REACTIONS.includes(n))]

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
export const KEPT_GUESS = 'Legal! Guardei esse palpite no caderno.'
/** After the user says a guess is wrong: which of the facts it joined, by number only, was misread. */
export const wrongGuess = (from: number[]) =>
  `Ih, então não é isso. Eu juntei ${from
    .map((n) => `o ${n}`)
    .join(', ')
    .replace(/, (?=[^,]*$)/, ' e ')}. ${from.length === 2 ? 'Qual dos dois' : 'Qual deles'} eu entendi errado?`

/** The pupil's reply to a fact taught while an exam doubt is open: it notes and offers to try the question again. */
export const RETRY = 'Anotei. Posso tentar responder de novo?'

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

const PT = {
  LEARNED,
  THANKS,
  NOTED,
  PROMPT_REACTIONS,
  REACTIONS,
  DONT_KNOW,
  DIDNT_GET,
  OWN_WORDS,
  CROSSED_OUT,
  KEPT_GUESS,
  wrongGuess,
  RETRY,
  CHAT,
  EMPTY,
  OPENERS,
  INSIST,
  because,
}
export type Lines = typeof PT

const list = (from: number[]) =>
  from
    .map(String)
    .join(', ')
    .replace(/, (?=[^,]*$)/, ' and ')

const EN_LEARNED = [
  'Oh, I get it!',
  'Wow!',
  'Whoa!',
  'Cool!',
  'Noted.',
  "It's in my notebook.",
  "Oh, I didn't know that one.",
  'One more for the notebook.',
  'Wait, let me write that down. Done.',
  'Look at that!',
  "Wow, that's new to me.",
  'Okay, got it.',
  "I'm curious now.",
  'Hm, I kept that.',
]
const EN_THANKS = 'Thanks for teaching me!'
const EN_NOTED = [
  'Noted.',
  "It's in my notebook.",
  'I kept that here.',
  'Wait, let me write that down. Done.',
  'Okay, got it.',
  'There, noted.',
  'I wrote it in my notebook.',
  'Written down.',
]
const EN_PROMPT_REACTIONS = [...EN_LEARNED, "Hmm, I didn't get that.", EN_THANKS]

/** The same lines in English, with the same rules: none names the topic or depends on whether what was taught is true. */
const EN: Lines = {
  LEARNED: EN_LEARNED,
  THANKS: EN_THANKS,
  NOTED: EN_NOTED,
  PROMPT_REACTIONS: EN_PROMPT_REACTIONS,
  REACTIONS: [...EN_PROMPT_REACTIONS, ...EN_NOTED.filter((n) => !EN_PROMPT_REACTIONS.includes(n))],
  DONT_KNOW: "I don't know that yet. Can you explain it to me?",
  DIDNT_GET: [
    "Hmm, I didn't get that. Can you explain it another way?",
    "I'm lost. Can you say it in other words?",
    "I couldn't write any of that down. Try again, a little slower?",
    'That one went right past me. Can you explain it again?',
    "I still don't get it. Can you go one part at a time?",
  ],
  OWN_WORDS: 'Can you explain it in your own words?',
  CROSSED_OUT: 'Okay, I crossed that out of my notebook.',
  KEPT_GUESS: 'Cool! I kept that guess in my notebook.',
  wrongGuess: (from) => `Oh, so that's not it. I joined ${list(from)}. Which ${from.length === 2 ? 'of the two' : 'one'} did I get wrong?`,
  RETRY: 'Noted. Can I try answering again?',
  CHAT: {
    confirmed: ['Yay! Then it stays like that in my notebook.', "Good. I'll keep it written that way.", "Okay, I won't touch that.", "Deal. What's next?"],
    amazed: ['Right? I keep thinking about it.', 'So cool. Is there more?', 'I thought so too. Tell me more?'],
    nice: ["I'm liking this. Keep going?", 'Really cool. And then?'],
    laugh: ['Hehe.', "Haha, and I'm writing it all down."],
    praise: ['Thanks! You taught me.', 'Thank you! I only know what you explained to me.', "I'm glad. Teach me more?"],
    other: ['Yay! Teach me more?'],
  },
  EMPTY: [
    'Everything! My notebook is blank. All I know is that the topic is called {tema}. Where do we start?',
    "I don't know anything about {tema} yet. Where do we start?",
    "My notebook doesn't have a single line. Of {tema} I only know the name. What comes first?",
    "I don't even know the beginning. What's the first thing I need to know about {tema}?",
  ],
  OPENERS: {
    whatIf: ['I was wondering:', "I'm curious about something:", 'A question:'],
    connect: ["I didn't connect the dots:", "There are two things in my notebook I couldn't put together:"],
  },
  INSIST: ["I get that it's like that, but why?", 'Okay, but why is it like that?', "I wrote it down, but I still don't get why."],
  because: (from) => `because of ${list(from)}`,
}

/** The pupil's fixed lines in a language. The Portuguese ones are the exports above, unchanged. */
export const linesFor = (locale: Locale): Lines => (locale === 'pt' ? PT : EN)
