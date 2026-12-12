import type { ComponentProps } from 'react'

type Shape = 'icon' | 'round' | 'close'

/**
 * A 44px button with one icon and no visible text: icon (no fill, muted), round (white, outlined) or close (a dialog's corner).
 * Use it for close, collapse, "…", the theme and language toggles; use Button when the action has a visible label.
 * Accessibility: `label` is required and becomes the accessible name (4.1.2); 44px target (2.5.8); focus ring by outline (2.4.7).
 * It renders the global class of its shape from app/globals.css; the icon is its child, marked aria-hidden by the caller.
 */
export function IconButton({
  label,
  shape = 'icon',
  className,
  type = 'button',
  ...rest
}: Omit<ComponentProps<'button'>, 'aria-label'> & { label: string; shape?: Shape }) {
  return <button type={type} className={className ? `${shape} ${className}` : shape} aria-label={label} {...rest} />
}
