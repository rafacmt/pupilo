import type { CSSProperties } from 'react'
import { faceMarkup, type Motion, tabsMarkup } from '../pupil/drawing'
import { EXPRESSIONS, type Expression, NEUTRAL, SECTIONS, type Sections } from '../pupil/reactions'
import { FIGURES, SHELF, TABS } from './figures'
import styles from './Stationery.module.css'

export type StationeryName = Exclude<
  keyof typeof FIGURES,
  | 'pupil'
  | 'front'
  | 'liveGhost'
  | 'shelfLeft'
  | 'shelfMiddle'
  | 'shelfRight'
  | 'wallLeft'
  | 'wallMiddle'
  | 'wallRight'
  | 'shelfBook'
  | 'shelfGhost'
  | 'shelfSpine'
>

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

/** A generated figure with the live pupil's face, in `expression` and looking as `motion` says, drawn into its `data-face` group. */
const withFace = (svg: string, expression: Expression, motion?: Motion) =>
  svg.replace(/(<g data-face[^>]*>).*?(<\/g>)/, `$1${faceMarkup({ ...NEUTRAL, ...EXPRESSIONS[expression] }, 0, undefined, motion)}$2`)

/** Every tab at full length, for a pupil drawn without a record of its own. */
const FULL = Object.fromEntries(SECTIONS.map((s) => [s.key, s.full])) as Sections

/** A generated figure with its tabs drawn into its `data-tabs` group at the lengths `sections` gives, as the live pupil's are. */
const withTabs = (svg: string, sections: Sections, steps: readonly (readonly string[])[]) =>
  svg.replace('<g data-tabs></g>', `<g>${tabsMarkup(sections, steps)}</g>`)

/** The front avatar looks to its right, toward the conversation beside it. */
const TOWARD_CHAT: Motion = { look: { x: 0.7, y: 0.1 }, talk: 0, t: 0 }

/** A pupil drawn as an isometric notebook in the colour of the nearest `data-pupil` scope, with the live pupil's face in `face`. */
export function PupilBook({ className, face = 'attentive' }: { className?: string; face?: Expression }) {
  const html = withFace(FIGURES.pupil, face)
  return (
    <span
      className={`${styles.figure} ${className ?? ''}`}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts and the face drawing, no user text
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/**
 * The pupil from the front, cover, pages, tabs at the lengths of its `sections` and face looking right, in the colour of
 * the nearest `data-pupil` scope.
 */
export function PupilFront({ sections = FULL, className }: { sections?: Sections; className?: string }) {
  return (
    <span
      className={`${styles.figure} ${className ?? ''}`}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts and the face drawing, no user text
      dangerouslySetInnerHTML={{ __html: withFace(withTabs(FIGURES.front, sections, TABS.front), 'attentive', TOWARD_CHAT) }}
    />
  )
}

/** The faint notebook with a "+" and no tabs, for a new pupil, in the same perspective as `PupilStill`. */
export function PupilGhost({ className }: { className?: string }) {
  return (
    <span
      className={`${styles.figure} ${className ?? ''}`}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text
      dangerouslySetInnerHTML={{ __html: FIGURES.liveGhost }}
    />
  )
}

/**
 * A pupil standing on the shelf, in the shelf's view, in the colour of the nearest `data-pupil` scope, its tabs at the
 * lengths of its `sections`; `ghost` is the empty place.
 */
export function ShelfBook({ ghost, spine, sections = FULL, className }: { ghost?: boolean; spine?: boolean; sections?: Sections; className?: string }) {
  return (
    <span
      className={`${styles.figure} ${className ?? ''}`}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text
      dangerouslySetInnerHTML={{ __html: ghost ? FIGURES.shelfGhost : spine ? FIGURES.shelfSpine : withTabs(FIGURES.shelfBook, sections, TABS.shelf) }}
    />
  )
}

/**
 * The shelf board, in the shelf's view and as wide as its parent: two fixed ends with brackets and a plain middle that
 * stretches. `wall` draws the wall shelf instead, a floating wooden board with a bookend at the right end, in the same
 * boxes. Its parent sets `--unit`, the pixels of one shelf unit.
 */
export function ShelfBoard({ wall, className }: { wall?: boolean; className?: string }) {
  const pieces = wall ? (['wallLeft', 'wallMiddle', 'wallRight'] as const) : (['shelfLeft', 'shelfMiddle', 'shelfRight'] as const)
  return (
    <span className={`${styles.figure} ${styles.board} ${className ?? ''}`} style={{ '--cap': SHELF.cap } as CSSProperties} aria-hidden="true">
      {pieces.map((piece) => (
        // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text
        <span key={piece} dangerouslySetInnerHTML={{ __html: FIGURES[piece] }} />
      ))}
    </span>
  )
}
