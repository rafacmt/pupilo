import type { ReactNode } from 'react'

/**
 * An error notice: something went wrong and the user can act on it.
 * Use it for a failed request or action, with the screen's own notice class; not for a hint or a status that needs no action.
 * Accessibility: `role="alert"` announces it when it appears (4.1.3); the error is said in words, not only by colour (1.4.1).
 * The text arrives translated from the caller and never reveals a correct answer or an exam criterion.
 */
export function Notice({ className, children }: { className: string; children: ReactNode }) {
  return (
    <p className={className} role="alert">
      {children}
    </p>
  )
}
