'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { isExample } from '../../lib/examples'
import { useLocale, usePageTitle, useText } from '../../lib/i18n'
import { LEVELS, levelOf } from '../../lib/levels'
import { usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { Icon } from '../icons'
import { PupilAvatar } from '../pupil/Still'
import { ButtonLink } from '../ui/Button'
import { Page } from './Page'
import page from './Page.module.css'
import { Pill } from './Pill'
import styles from './PupilFrame.module.css'

const TEXT = {
  pt: {
    missing: 'Este pupilo não está neste navegador.',
    shelf: 'Ir para a prateleira',
    teach: 'Ensinar',
    lesson: 'Aula',
    sheet: 'Folha para o professor',
    example: 'Exemplo',
  },
  en: {
    missing: 'This pupil is not in this browser.',
    shelf: 'Go to the shelf',
    teach: 'Teach',
    lesson: 'Lesson',
    sheet: 'Teacher’s sheet',
    example: 'Example',
  },
}

/**
 * A pupil's screen, in its colour: one slim bar, like a chat app's title bar, with the pupil at 32px, its name, level
 * and topic (the name alone below 900px, where the bottom bar leads back), over the lesson, which fills the column and fills the two places the bar leaves, the live pupil and the
 * lesson's actions. The notebook, the exams and the diploma open in the lesson's panel, so there are no tabs. The
 * teacher's sheet keeps the bar with "Ensinar". A notice when this browser has no such pupil.
 */
export function PupilFrame({ id, children }: { id: string; children: ReactNode }) {
  const [pupils] = usePupils()
  const t = useText(TEXT)
  const locale = useLocale()
  const path = usePathname()
  const pupil = pupils?.find((p) => p.id === id)
  const base = `/pupils/${id}`
  const lesson = path === base
  usePageTitle(pupil && `${lesson ? t.lesson : t.sheet} · ${pupil.name}`)
  if (!pupils) return null
  if (!pupil)
    return (
      <Page title={t.missing} back>
        <div>
          <ButtonLink variant="primary" href="/app">
            {t.shelf}
          </ButtonLink>
        </div>
      </Page>
    )

  const level = levelOf(pupil)
  return (
    <div data-pupil={pupil.color}>
      <main id="content" tabIndex={-1} className={page.page} data-fill={lesson || undefined}>
        <header className={styles.bar}>
          {lesson && (
            <Link className={`round ${styles.back}`} href="/app" aria-label={t.shelf}>
              <Icon name="back" />
            </Link>
          )}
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
              <LevelMark level={level} label={locale === 'pt' ? LEVELS[level - 1].name : LEVELS[level - 1].en.name} showLabel />
            </Pill>
            {isExample(pupil) && <Pill>{t.example}</Pill>}
            <span className={`muted ${styles.topic}`}>{pupil.topic}</span>
          </div>
          {lesson ? (
            <div id="lesson-actions" className={styles.actions} />
          ) : (
            <ButtonLink variant="primary" href={base}>
              {t.teach}
            </ButtonLink>
          )}
        </header>
        <div className={page.body}>{children}</div>
      </main>
    </div>
  )
}
