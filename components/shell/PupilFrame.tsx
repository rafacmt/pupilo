'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { LEVELS, levelOf } from '../../lib/levels'
import { usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { PupilAvatar } from '../pupil/Still'
import { Page } from './Page'
import page from './Page.module.css'
import { Pill } from './Pill'
import styles from './PupilFrame.module.css'

/**
 * A pupil's screen, in its colour: one slim bar, like a chat app's title bar, with the pupil at 32px, its name, level
 * and topic (the name alone below 900px, where the bottom bar leads back), over the lesson, which fills the column and fills the two places the bar leaves, the live pupil and the
 * lesson's actions. The notebook, the exams and the diploma open in the lesson's panel, so there are no tabs. The
 * teacher's sheet keeps the bar with "Ensinar". A notice when this browser has no such pupil.
 */
export function PupilFrame({ id, children }: { id: string; children: ReactNode }) {
  const [pupils] = usePupils()
  const path = usePathname()
  if (!pupils) return null
  const pupil = pupils.find((p) => p.id === id)
  if (!pupil)
    return (
      <Page title="Este pupilo não está neste navegador." back>
        <div>
          <Link className="primary" href="/app">
            Ir para a prateleira
          </Link>
        </div>
      </Page>
    )

  const base = `/pupils/${id}`
  const lesson = path === base
  const level = levelOf(pupil)
  return (
    <div data-pupil={pupil.color}>
      <main id="content" tabIndex={-1} className={page.page} data-fill={lesson || undefined}>
        <header className={styles.bar}>
          {lesson ? (
            <div id="lesson-pupil" className={styles.avatar} />
          ) : (
            <span className={styles.avatar}>
              <PupilAvatar pupil={pupil} />
            </span>
          )}
          <div id={lesson ? 'lesson-who' : undefined} className={styles.who}>
            <h1 tabIndex={-1}>{pupil.name}</h1>
            <Pill>
              <LevelMark level={level} label={LEVELS[level - 1].name} showLabel />
            </Pill>
            <span className={`muted ${styles.topic}`}>{pupil.topic}</span>
          </div>
          {lesson ? (
            <div id="lesson-actions" className={styles.actions} />
          ) : (
            <Link className="primary" href={base}>
              Ensinar
            </Link>
          )}
        </header>
        <div className={page.body}>{children}</div>
      </main>
    </div>
  )
}
