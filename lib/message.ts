export const MESSAGE_MAX = 500

export function truncateMessage(text: string): string {
  const last = text.codePointAt(MESSAGE_MAX - 1) ?? 0
  return text.slice(0, last > 0xffff ? MESSAGE_MAX - 1 : MESSAGE_MAX)
}
