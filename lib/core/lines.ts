import type { Guess } from './notebook'

/** One sentence the pupil says. `fact` is the notebook number it rests on; a guess carries where it came from. */
export type Line = { text: string; fact: number | null; guess?: Guess }

export const GOT_IT = 'Ah, entendi!'
export const THANKS = 'Obrigado por me ensinar!'
export const REACTIONS = [GOT_IT, 'Hmm, não entendi.', 'Legal!', 'Nossa!', 'Eita!', 'Uau!', 'Caramba!', 'Que demais!', 'Hum, entendi.', THANKS]

export const DONT_KNOW = 'Isso eu ainda não sei. Me explica?'
export const DIDNT_GET = 'Hmm, não entendi. Me explica de outro jeito?'
export const CROSSED_OUT = 'Tá, risquei isso do caderno.'
export const KEPT_GUESS = 'Legal! Guardei esse palpite no caderno.'
export const WRONG_GUESS = 'Ih, então não é isso. Obrigado por me corrigir!'
/** Replies to chat and to a confirmation that teaches nothing new. Fixed, so they carry no content. */
export const CHAT = [
  'Oba! Me ensina mais?',
  'Haha, né? Me conta mais!',
  'Legal! O que mais você sabe disso?',
  'Hehe. E o que vem depois?',
  'Que bom! Tem mais coisa pra me ensinar?',
]

export const because = (from: number[]) =>
  `por causa ${from
    .map((n) => `do ${n}`)
    .join(', ')
    .replace(/, (?=[^,]*$)/, ' e ')}`
export const spoken = (lines: Line[]) => lines.map((l) => l.text).join(' ')
