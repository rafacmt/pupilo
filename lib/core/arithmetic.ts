import type { Locale } from './locale'

export type Sum = { a: number | string; op: '+' | '-' | '*' | '/'; b: number | string }

const NUMBER = {
  pt: /^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?$/,
  en: /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/,
}

function parseWrittenNumber(token: string, locale: Locale) {
  const number = token.trim().replace(/\s*%$/, '').replace('−', '-')
  if (!NUMBER[locale].test(number)) return Number.NaN
  return Number(locale === 'pt' ? number.replace(/\./g, '').replace(',', '.') : number.replace(/,/g, ''))
}

export const parseNumber = (t: string) => parseWrittenNumber(t, 'pt')
export const parseNumberEn = (t: string) => parseWrittenNumber(t, 'en')

/**
 * Does the sum the model asked for, only with numbers written in `facts`, read and written as in `locale`.
 * A percentage keeps the meaning it has in the facts: 100 + 10% is 110 and 100 * 10% is 10.
 * Returns null when a number is not in the facts or the result is not finite.
 */
export function calculate({ a, op, b }: Sum, facts: string, locale: Locale = 'pt'): string | null {
  const parse = locale === 'pt' ? parseNumber : parseNumberEn
  const written = (facts.match(/[+−-]?\d+(?:[.,]\d+)*(?:\s*%)?/g) ?? []).map((t) => ({ value: parse(t), percent: t.endsWith('%') }))
  function operand(input: number | string) {
    const value = typeof input === 'string' ? parse(input) : input
    const matches = written.filter((t) => t.value === value && (typeof input === 'number' || t.percent === input.trim().endsWith('%')))
    return matches.length && matches.every((t) => t.percent === matches[0].percent) ? matches[0] : null
  }
  const left = operand(a)
  const right = operand(b)
  if (!left || !right) return null
  const additive = op === '+' || op === '-'
  const sign = op === '-' ? -1 : 1
  const { value: x, percent: pa } = left
  const { value: y, percent: pb } = right
  if (additive && pa && !pb) return null
  const result =
    additive && pb && !pa
      ? x * (1 + (sign * y) / 100)
      : additive
        ? x + sign * y
        : op === '*'
          ? (pa ? x / 100 : x) * (pb ? y / 100 : y)
          : (pa ? x / 100 : x) / (pb ? y / 100 : y)
  if (!Number.isFinite(result)) return null
  return Number(result.toFixed(2)).toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-US') + (additive && pa && pb ? '%' : '')
}
