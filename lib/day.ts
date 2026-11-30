const DAY = 86_400_000

const dayOf = (at: number) => new Date(at).toDateString()

/** "Hoje", "Ontem", "12 de novembro", or "12 de novembro de 2025" outside the current year. */
export function dayLabel(at: number, now = Date.now()): string {
  if (dayOf(at) === dayOf(now)) return 'Hoje'
  if (dayOf(at) === dayOf(now - DAY)) return 'Ontem'
  const year = new Date(at).getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric'
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year }).format(at)
}

/**
 * Where a new day starts in a conversation: the index of each dated message whose day differs from the last dated one
 * before it, with that day's label. Messages without a date belong to the day before them; older records have none.
 */
export function dayBreaks(chat: { at?: number }[], now = Date.now()): Map<number, string> {
  const breaks = new Map<number, string>()
  let last: string | null = null
  chat.forEach((message, i) => {
    if (message.at === undefined || dayOf(message.at) === last) return
    last = dayOf(message.at)
    breaks.set(i, dayLabel(message.at, now))
  })
  return breaks
}
