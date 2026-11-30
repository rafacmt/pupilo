'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { taught } from '../../lib/core/notebook'
import { LEVELS, levelOf } from '../../lib/levels'
import { usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { PupilBook } from '../stationery/Stationery'
import { Page } from './Page'
import styles from './Page.module.css'

/**
 * A pupil's screen, in its colour: the header with its name, level, topic and facts over the lesson, which fills the
 * column and fills two places the header leaves, the live pupil and the lesson's actions. The notebook, the exams and
 * the diploma open in the lesson's panel, so there are no tabs. The teacher's sheet keeps the header with "Ensinar".
 * A notice when this browser has no such pupil.
 */
export function PupilFrame({ id, children }: { id: string; children: ReactNode }) {
  const [pupils] = usePupils()
  const path = usePathname()
  if (!pupils) return null
  const pupil = pupils.find((p) => p.id === id)
  if (!pupil)
    return (
      <Page title="Esse pupilo não mora neste navegador." back>
        <div>
          <Link className="primary" href="/">
            Ir para a prateleira
          </Link>
        </div>
      </Page>
    )

  const base = `/pupils/${id}`
  const lesson = path === base
  const level = levelOf(pupil)
  const facts = taught(pupil.notebook).length
  return (
    <div data-pupil={pupil.color}>
      <Page
        back
        wide
        fill={lesson}
        still={lesson ? <div id="lesson-pupil" className={styles.still} /> : <PupilBook className={styles.still} />}
        title={
          <>
            {pupil.name} <LevelMark level={level} label={LEVELS[level - 1].name} showLabel />
          </>
        }
        line={`${pupil.topic} · ${facts} ${facts === 1 ? 'fato' : 'fatos'}`}
        action={
          lesson ? (
            <div id="lesson-actions" className={styles.lessonActions} />
          ) : (
            <Link className="primary" href={base}>
              Ensinar
            </Link>
          )
        }
      >
        {children}
      </Page>
    </div>
  )
}
