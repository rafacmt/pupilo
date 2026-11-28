export type Sum = { a: number; op: '+' | '-' | '*' | '/'; b: number }

const WRITTEN_NUMBER = /\d+(?:\.\d{3})*(?:,\d+)?%?/g

/** Reads a number as written in Brazilian Portuguese: "1.000,5" is 1000.5 and "10%" is 10. */
export const parseNumber = (t: string) =>
  Number(
    t
      .replace(/\.(?=\d{3})/g, '')
      .replace(',', '.')
      .replace('%', ''),
  )

/**
 * Does the sum the model asked for, only with numbers written in `facts`.
 * A percentage keeps the meaning it has in the facts: 100 + 10% is 110 and 100 * 10% is 10.
 * Returns null when a number is not in the facts or the result is not finite.
 */
export function calculate({ a, op, b }: Sum, facts: string): string | null {
  const written = facts.match(WRITTEN_NUMBER) ?? []
  const has = (x: number) => written.some((t) => parseNumber(t) === x)
  const percent = (x: number) => written.some((t) => t.endsWith('%') && parseNumber(t) === x)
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
  return Number(result.toFixed(2)).toLocaleString('pt-BR') + (additive && pa && pb ? '%' : '')
}
