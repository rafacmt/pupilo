import type { ComponentProps } from 'react'
import styles from './Swatch.module.css'

/**
 * One colour to pick, as a radio in a named group: the pupil's cover colour, or the drawing's ink.
 * Use it inside a fieldset whose legend or label names the choice; give every swatch of the group the same `name`.
 * Accessibility: APG "Radio Group" with native radios: the position in the group is read and the arrow keys move the choice; `label` is the accessible name (4.1.2); 44px hit area on the cover swatch (2.5.8); focus ring by outline (2.4.7).
 *
 * `color` is any CSS colour, a token's `var()` included. The native radio is drawn invisible over the swatch.
 */
export function Swatch({
  color,
  label,
  variant,
  title,
  ...rest
}: Omit<ComponentProps<'input'>, 'type' | 'color'> & { color: string; label: string; variant: 'cover' | 'ink' }) {
  return (
    <label className={styles.swatch} data-variant={variant} style={{ background: color }} title={title}>
      <input type="radio" aria-label={label} {...rest} />
    </label>
  )
}
