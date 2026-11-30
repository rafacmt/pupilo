import { FIGURES } from './figures'
import styles from './Stationery.module.css'

export type StationeryName = Exclude<keyof typeof FIGURES, 'pupil' | 'front' | 'shelfLeft' | 'shelfMiddle' | 'shelfRight'>

/**
 * One object of school stationery, drawn in isometric view in the tokens' colours. The same object for every topic:
 * it carries no content. `size` is its width in pixels; without it, the width comes from `className`.
 */
export function Stationery({ name, size, className }: { name: StationeryName; size?: number; className?: string }) {
  return (
    <span
      className={`${styles.figure} ${className ?? ''}`}
      style={size ? { width: size } : undefined}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text
      dangerouslySetInnerHTML={{ __html: FIGURES[name] }}
    />
  )
}

/** A pupil drawn as an isometric notebook in the colour of the nearest `data-pupil` scope. */
export function PupilBook({ className }: { className?: string }) {
  return (
    <span
      className={`${styles.figure} ${className ?? ''}`}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text
      dangerouslySetInnerHTML={{ __html: FIGURES.pupil }}
    />
  )
}

/** The pupil from the front, cover, pages, tabs and face, in the colour of the nearest `data-pupil` scope. */
export function PupilFront({ className }: { className?: string }) {
  return (
    <span
      className={`${styles.figure} ${className ?? ''}`}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text
      dangerouslySetInnerHTML={{ __html: FIGURES.front }}
    />
  )
}

/** The shelf board, level and as wide as its parent: two fixed ends with brackets and a plain middle that stretches. */
export function ShelfBoard({ className }: { className?: string }) {
  return (
    <span className={`${styles.figure} ${styles.board} ${className ?? ''}`} aria-hidden="true">
      {(['shelfLeft', 'shelfMiddle', 'shelfRight'] as const).map((piece) => (
        // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text
        <span key={piece} dangerouslySetInnerHTML={{ __html: FIGURES[piece] }} />
      ))}
    </span>
  )
}
