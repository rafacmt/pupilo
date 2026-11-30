/** The two languages of the product: Brazilian Portuguese and English. */
export type Locale = 'pt' | 'en'

/** The language for a browser's own: Portuguese for any `pt-*`, English otherwise. */
export const localeOf = (language: string | undefined): Locale => (language?.toLowerCase().startsWith('pt') ? 'pt' : 'en')

/**
 * The note added to a prompt when the user teaches in English. The Portuguese prompts stay as they are, so the
 * Portuguese pupil and its evals are unchanged; in English the model is told to write in the user's language.
 */
const IN_ENGLISH = `

Idioma: o professor fala inglês. Escreva em inglês tudo o que você devolve (frases, fatos, perguntas), com as palavras exatas do professor. As regras acima valem do mesmo jeito.`

/** A prompt in a language: as written in Portuguese, plus `IN_ENGLISH` in English. */
export const inLocale = (prompt: string, locale: Locale) => (locale === 'pt' ? prompt : prompt + IN_ENGLISH)
