import type { Locale } from './locale'

/** The three examiners, in a fixed order: the screen gives each a tone by its position. Names are shown in the interface. */
export const EXAMINERS = ['Professora Exata', 'Seu Porquê', 'Tia Exemplo'] as const

/** The examiner's position plus one, for its colour on screen; 1 for a name outside the list. */
export const toneOf = (examiner: string) => (EXAMINERS.indexOf(examiner as (typeof EXAMINERS)[number]) + 1 || 1) as 1 | 2 | 3

const ENGLISH: Record<(typeof EXAMINERS)[number], string> = { 'Professora Exata': 'Ms. Exact', 'Seu Porquê': 'Mr. Why', 'Tia Exemplo': 'Aunt Example' }

/** The name an examiner is shown by in a language. The Portuguese name is also the examiner's id. */
export const examinerName = (examiner: string, locale: Locale) => (locale === 'pt' ? examiner : (ENGLISH[examiner as (typeof EXAMINERS)[number]] ?? examiner))
