import type { ComponentProps } from 'react'

/**
 * A modal dialog: the native `<dialog>`, named by the id of its visible title.
 * Use it for every overlay that blocks the page: open it with `showModal()`, by its ref or with `useDialog`; its shape (centred, a sheet from the bottom edge, a side panel) comes from the caller's `className`.
 * Accessibility: APG "Dialog (Modal)": `showModal()` keeps focus inside, makes the page inert and closes on Escape; `labelledBy` names it by its title (4.1.2); on close the browser returns focus to the element that had it before (2.4.3).
 *
 * `open` is left out on purpose: the attribute would show it without the modal behaviour.
 */
export function Dialog({ labelledBy, ...rest }: Omit<ComponentProps<'dialog'>, 'aria-labelledby' | 'open'> & { labelledBy: string }) {
  return <dialog aria-labelledby={labelledBy} {...rest} />
}
