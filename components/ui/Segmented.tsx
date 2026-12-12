import type { CSSProperties } from 'react'
import styles from './Segmented.module.css'

/**
 * A single choice among a few, as a segmented control: equal segments, and one pill that slides to the chosen one.
 * Use it inside a fieldset whose legend names the choice, for two to four short options; use Switch for on or off.
 * Accessibility: APG "Radio Group" with native radios, so the arrow keys move the choice and the position is read (4.1.2); each label names its radio; focus ring by outline on the segment (2.4.7).
 *
 * Every option's `label` arrives translated; `lang` marks one in another language.
 */
export function Segmented<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string
  options: { value: T; label: string; lang?: string }[]
  value: T
  onChange: (value: T) => void
}) {
  const at = options.findIndex((o) => o.value === value)
  return (
    <div className={styles.track} style={{ '--count': options.length, '--at': at } as CSSProperties}>
      <span className={styles.thumb} aria-hidden="true" />
      {options.map((o) => (
        <label key={o.value} className={styles.segment} lang={o.lang}>
          <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
          {o.label}
        </label>
      ))}
    </div>
  )
}
