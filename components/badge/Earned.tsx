'use client'

import { useState } from 'react'
import { ACHIEVEMENTS, type AchievementId, BARE, dressed, type Wearing, wornBy } from '../../lib/achievements'
import { tap } from '../../lib/haptic'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { useDialog } from '../dialog/useDialog'
import { coverColor } from '../pupil/color'
import { BACK, stillOf } from '../pupil/stills'
import { Badge } from './Badge'
import styles from './Badge.module.css'

/**
 * Tells the user, in the middle of a conversation, which badges they just earned, one at a time: the badge, the item
 * it releases and the pupil wearing that item alone. With more than one, the user steps through them. On the last,
 * `wear` puts the items on this pupil when it does not have them on yet.
 */
export function Earned({
  fresh,
  pupil,
  badges,
  wear,
  close,
}: {
  fresh: AchievementId[]
  pupil: PupilRecord
  badges: AchievementId[]
  wear: (wearing: Wearing) => void
  close: () => void
}) {
  const { dismiss, props } = useDialog(close)
  const [at, setAt] = useState(0)
  const earned = ACHIEVEMENTS.filter((a) => fresh.includes(a.id))
  const shown = earned[at]
  const last = at === earned.length - 1
  const wearing = dressed(pupil, fresh)
  const on = JSON.stringify(wornBy({ ...pupil, wearing }, badges)) === JSON.stringify(wornBy(pupil, badges))
  const go = (to: number) => {
    tap()
    setAt(to)
  }

  return (
    <dialog {...props} className={styles.earned} data-pupil={pupil.color} aria-labelledby="earned-title">
      <div className={styles.sheet}>
        <h2 id="earned-title">Nova Conquista</h2>
        <div key={shown.id} className={styles.slide} aria-live="polite">
          <div className={styles.looks}>
            {/* biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise */}
            <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil), { ...BARE, ...shown.wear }, 'stickers' in shown.wear ? BACK : 0)} alt="" />
          </div>
          <div className={styles.what}>
            <Badge id={shown.id} earned />
            <p>
              <b>{shown.title}</b>
              <br />
              <span className="muted small">Liberou {shown.reward.toLowerCase()} para todos os seus pupilos</span>
            </p>
          </div>
        </div>
        {earned.length > 1 && (
          <div className={styles.dots}>
            {earned.map((a, i) => (
              <button
                key={a.id}
                type="button"
                aria-label={`Conquista ${i + 1} de ${earned.length}: ${a.title}`}
                aria-current={i === at || undefined}
                onClick={() => go(i)}
              />
            ))}
          </div>
        )}
        <footer>
          {!last ? (
            <button type="button" className="primary" onClick={() => go(at + 1)}>
              Próxima
            </button>
          ) : on ? (
            <button type="button" className="primary" onClick={dismiss}>
              Continuar
            </button>
          ) : (
            <>
              <button type="button" className="quiet" onClick={dismiss}>
                Agora Não
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  wear(wearing)
                  dismiss()
                }}
              >
                Vestir em {pupil.name}
              </button>
            </>
          )}
        </footer>
      </div>
    </dialog>
  )
}
