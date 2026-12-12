import Link from 'next/link'
import type { ComponentProps } from 'react'

type Variant = 'primary' | 'quiet' | 'ghost'

function classes(variant: Variant, className?: string) {
  return className ? `${variant} ${className}` : variant
}

/**
 * A pill button with a visible label: primary (one per screen), quiet (subtle fill) or ghost (no fill until hovered).
 * Use it for any action with a visible label; use ButtonLink when it goes to another page.
 * Accessibility: the label is the accessible name (4.1.2); 44px target (2.5.8); focus ring by outline (2.4.7).
 * It renders the global class of its variant from app/globals.css, and `type` is "button" unless the caller says "submit".
 */
export function Button({ variant, className, type = 'button', ...rest }: ComponentProps<'button'> & { variant: Variant }) {
  return <button type={type} className={classes(variant, className)} {...rest} />
}

/**
 * A link that looks like Button, in the same three variants.
 * Use it for navigation inside the app; use Button for an action that stays on the page.
 * Accessibility: the label is the accessible name (4.1.2) and it stays a link to assistive technology (1.3.1); 44px target inside a Page, whose CSS lays out these links (2.5.8); focus ring by outline (2.4.7).
 */
export function ButtonLink({ variant, className, ...rest }: ComponentProps<typeof Link> & { variant: Variant }) {
  return <Link className={classes(variant, className)} {...rest} />
}
