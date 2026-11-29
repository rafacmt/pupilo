import type { AchievementId } from '../../lib/achievements'
import { GLYPHS } from './glyphs'
import styles from './SealMark.module.css'
import { GLYPH_TRANSFORM, RINGS, SEAL, type Tier } from './seal'

/**
 * An achievement's seal as lines in the current text colour: the glyph and one ring per tier. A seal not earned yet
 * has one dashed ring; with `progress` (0 to 1) that ring is solid and an arc runs over it. Decorative: the caller
 * names it in text.
 */
export function SealMark({ id, tier, progress, className }: { id: AchievementId; tier: Tier; progress?: number; className?: string }) {
  return (
    <svg className={`${styles.seal} ${className ?? ''}`} viewBox={`0 0 ${SEAL} ${SEAL}`} aria-hidden="true">
      {tier === 0 && <circle cx={SEAL / 2} cy={SEAL / 2} r={RINGS[0]} data-ring={progress == null ? 'dashed' : 'track'} />}
      {tier === 0 && progress != null && (
        <circle cx={SEAL / 2} cy={SEAL / 2} r={RINGS[0]} pathLength={1} strokeDasharray={`${Math.min(1, progress)} 1`} data-ring="progress" />
      )}
      {RINGS.slice(0, tier).map((r) => (
        <circle key={r} cx={SEAL / 2} cy={SEAL / 2} r={r} />
      ))}
      <path d={GLYPHS[id]} transform={GLYPH_TRANSFORM} />
    </svg>
  )
}
