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
 * The pages of one pupil: its header with "Ensinar", its tabs, in its colour; or a notice when this browser has no
 * such pupil. On the diploma page "Ensinar" is quiet, so printing is the page's one primary action. On the lesson
 * ("Aula") the page fills the column, and the header leaves two places the lesson fills: the live pupil and the
 * lesson's actions.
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
            <Link className={path === `${base}/diploma` ? 'quiet' : 'primary'} href={base}>
              Ensinar
            </Link>
          )
        }
        tabs={{
          label: pupil.name,
          items: [
            { href: base, label: 'Aula' },
            { href: `${base}/notebook`, label: 'Caderno' },
            { href: `${base}/exams`, label: 'Provas' },
            { href: `${base}/diploma`, label: 'Diploma' },
            { href: `${base}/settings`, label: 'Gerenciar' },
          ],
        }}
      >
        {children}
      </Page>
    </div>
  )
}
