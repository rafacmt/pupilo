/** The two languages of the product: Brazilian Portuguese and English. */
export type Locale = 'pt' | 'en'

/** The language for a browser's own: Portuguese for any `pt-*`, English otherwise. */
export const localeOf = (language: string | undefined): Locale => (language?.toLowerCase().startsWith('pt') ? 'pt' : 'en')
