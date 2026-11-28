import type { Guess } from './notebook'

/** One sentence the pupil says. `fact` is the notebook number it rests on; a guess carries where it came from. */
export type Line = { text: string; fact: number | null; guess?: Guess }

export const REACTIONS = ['Ah, entendi!', 'Hmm, não entendi.', 'Legal!', 'Nossa!', 'Eita!', 'Obrigado por me ensinar!']

export const because = (from: number[]) =>
  `por causa ${from
    .map((n) => `do ${n}`)
    .join(', ')
    .replace(/, (?=[^,]*$)/, ' e ')}`
