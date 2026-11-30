'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { sealsOf } from '../../lib/achievements'
import { taught } from '../../lib/core/notebook'
import { LEVELS, levelOf } from '../../lib/levels'
import { sectionsOf } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { coverColor } from '../pupil/color'
import { stillOf } from '../pupil/stills'
import { Page } from './Page'
import styles from './Page.module.css'

/**
 * The pages of one pupil: its header with "Ensinar", its tabs, in its colour; or a notice when this browser has no
 * such pupil. On the diploma page "Ensinar" is quiet, so printing is the page's one primary action.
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
  const level = levelOf(pupil)
  const facts = taught(pupil.notebook).length
  return (
    <div data-pupil={pupil.color}>
      <Page
        back
        wide
        still={
          // biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise
          <img className={styles.still} src={stillOf(coverColor(pupil.color), sectionsOf(pupil), sealsOf(pupil))} alt="" />
        }
        title={
          <>
            {pupil.name} <LevelMark level={level} label={LEVELS[level - 1].name} showLabel />
          </>
        }
        line={`${pupil.topic} · ${facts} ${facts === 1 ? 'fato' : 'fatos'}`}
        action={
          <Link className={path === `${base}/diploma` ? 'quiet' : 'primary'} href={base}>
            Ensinar
          </Link>
        }
        tabs={{
          label: pupil.name,
          items: [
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
