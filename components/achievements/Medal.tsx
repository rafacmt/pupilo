import type { AchievementId } from '../../lib/achievements'
import { GLYPHS } from './glyphs'
import styles from './Medal.module.css'
import { MEDAL } from './medals'
import type { Tier } from './seal'

/** One pupil colour per group of achievements: writing, conversation, linking, exams, doubts, and reach. */
const COLOR: Record<AchievementId, 'yellow' | 'orange' | 'pink' | 'purple' | 'blue' | 'cyan'> = {
  'first-fact': 'blue',
  facts: 'blue',
  corrected: 'blue',
  'own-words': 'blue',
  'why-answered': 'pink',
  spoken: 'pink',
  connected: 'purple',
  guess: 'purple',
  'first-exam': 'orange',
  'second-round': 'orange',
  'score-up': 'orange',
  perfect: 'orange',
  'doubt-solved': 'yellow',
  'no-doubts': 'yellow',
  'tried-to-trick': 'yellow',
  polymath: 'cyan',
  'source-read': 'cyan',
  'sheet-printed': 'cyan',
}

const { cx, cy, disc, rim } = MEDAL
/** How far the face sits above the medal's side, so the two together are one circle centred on the rosette. */
const DEPTH = 1.5

/**
 * An achievement's medal: a coloured disc on a paper rosette with two ribbon tails. The tier is the finish: Lápis
 * matte, Caneta glossy enamel, Nanquim with a milled metal rim. Not earned, it is a pale paper cut-out; with
 * `progress` (0 to 1) an arc in its colour runs round the disc. Decorative: the caller names it in text.
 */
export function Medal({ id, tier, progress, className }: { id: AchievementId; tier: Tier; progress?: number; className?: string }) {
  return (
    <svg
      className={`${styles.medal} ${className ?? ''}`}
      viewBox={`0 0 ${MEDAL.width} ${MEDAL.height}`}
      data-color={COLOR[id]}
      data-tier={tier}
      aria-hidden="true"
    >
      {tier > 0 && <circle className={styles.halo} cx={cx} cy={cy + 8} r={disc + 6} />}
      {MEDAL.tails.map((d, i) => (
        <path key={d} className={styles.tail} data-side={i} d={d} />
      ))}
      <path className={styles.edge} d={MEDAL.edge} />
      {tier > 0 && <circle className={styles.side} cx={cx} cy={cy} r={disc} />}
      <circle className={styles.disc} cx={cx} cy={tier > 0 ? cy - DEPTH : cy} r={tier > 0 ? disc - DEPTH : disc} />
      {tier === 3 && <circle className={styles.rim} cx={cx} cy={cy} r={rim} />}
      {tier === 3 && <path className={styles.milling} d={MEDAL.milling} />}
      {tier === 2 && <circle className={styles.ring} cx={cx} cy={cy} r={rim - 3} />}
      {tier >= 2 && <path className={styles.glint} d={MEDAL.glint} />}
      {tier === 0 && progress != null && (
        <>
          <circle className={styles.track} cx={cx} cy={cy} r={disc - 2} />
          <circle className={styles.progress} cx={cx} cy={cy} r={disc - 2} pathLength={1} strokeDasharray={`${Math.min(1, progress)} 1`} />
        </>
      )}
      <path className={styles.glyph} d={GLYPHS[id]} transform={MEDAL.glyph} />
    </svg>
  )
}
