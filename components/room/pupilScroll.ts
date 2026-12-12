/** Keep the greeting in view when space permits, even with the keyboard or a question open. */
export function pupilHeight(viewport: number, available: number) {
  const ideal = Math.min(380, Math.max(220, viewport * 0.44))
  return Math.round(Math.max(96, Math.min(ideal, available)))
}
