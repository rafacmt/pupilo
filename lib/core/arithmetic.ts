import type { Locale } from './locale'

export type Sum = { a: number; op: '+' | '-' | '*' | '/'; b: number }

const WRITTEN_NUMBER = /\d+(?:\.\d{3})*(?:,\d+)?%?/g
const WRITTEN_NUMBER_EN = /\d+(?:,\d{3})*(?:\.\d+)?%?/g

/** Reads a number as written in Brazilian Portuguese: "1.000,5" is 1000.5 and "10%" is 10. */
export const parseNumber = (t: string) =>
  Number(
    t
      .replace(/\.(?=\d{3})/g, '')
      .replace(',', '.')
      .replace('%', ''),
  )

/** Reads a number as written in English: "1,000.5" is 1000.5 and "10%" is 10. */
export const parseNumberEn = (t: string) => Number(t.replace(/,/g, '').replace('%', ''))

/**
 * Does the sum the model asked for, only with numbers written in `facts`, read and written as in `locale`.
 * A percentage keeps the meaning it has in the facts: 100 + 10% is 110 and 100 * 10% is 10.
 * Returns null when a number is not in the facts or the result is not finite.
 */
export function calculate({ a, op, b }: Sum, facts: string, locale: Locale = 'pt'): string | null {
  const written = facts.match(locale === 'pt' ? WRITTEN_NUMBER : WRITTEN_NUMBER_EN) ?? []
  const parse = locale === 'pt' ? parseNumber : parseNumberEn
  const has = (x: number) => written.some((t) => parse(t) === x)
  const percent = (x: number) => written.some((t) => t.endsWith('%') && parse(t) === x)
  if (!has(a) || !has(b)) return null
  const additive = op === '+' || op === '-'
  const sign = op === '-' ? -1 : 1
  const pa = percent(a)
  const pb = percent(b)
  const result =
    additive && pb && !pa
      ? a * (1 + (sign * b) / 100)
      : additive
        ? a + sign * b
        : op === '*'
          ? (pa ? a / 100 : a) * (pb ? b / 100 : b)
          : (pa ? a / 100 : a) / (pb ? b / 100 : b)
  if (!Number.isFinite(result)) return null
  return Number(result.toFixed(2)).toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-US') + (additive && pa && pb ? '%' : '')
}
