'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type CSSProperties, useState } from 'react'
import { returningDoubts } from '../../lib/doubts'
import { isExample } from '../../lib/examples'
import { useLocale, useText } from '../../lib/i18n'
import { LEVELS, levelOf, missionLine, missionOf } from '../../lib/levels'
import type { PupilRecord } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { Icon } from '../icons'
import { summarise } from '../insights/summary'
import { FirstRun } from '../onboarding/FirstRun'
import { PupilAvatar } from '../pupil/Still'
import { Card } from '../shell/Card'
import { Page } from '../shell/Page'
import { SHELF } from '../stationery/figures'
import { PupilBook, ShelfBoard, ShelfBook } from '../stationery/Stationery'
import { CoverFlow } from './CoverFlow'
import { CreatePupil } from './CreatePupil'
import styles from './Shelf.module.css'

const TEXT = {
  pt: {
    open: (name: string, topic: string) => `Abrir ${name}, ${topic}`,
    openDoubts: (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`),
    doubts: (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`),
    example: 'Exemplo',
    createOne: 'Criar um pupilo',
    create: 'Novo pupilo',
    shelf: 'Prateleira',
    review: 'Hora de revisar',
    back: (name: string, doubts: string) => `${name} voltou da prova com ${doubts}.`,
    reviewWith: (name: string) => `Revisar com ${name}`,
    archived: 'Arquivados',
    archivedHint: 'Para trazer um de volta, abra e use “Desarquivar” no menu “…”.',
    next: 'Próximo passo',
    teach: 'Ensinar',
  },
  en: {
    open: (name: string, topic: string) => `Open ${name}, ${topic}`,
    openDoubts: (n: number) => (n === 1 ? '1 open doubt' : `${n} open doubts`),
    doubts: (n: number) => (n === 1 ? '1 doubt' : `${n} doubts`),
    example: 'Example',
    createOne: 'Create a pupil',
    create: 'New pupil',
    shelf: 'Shelf',
    review: 'Time to review',
    back: (name: string, doubts: string) => `${name} came back from the exam with ${doubts}.`,
    reviewWith: (name: string) => `Review with ${name}`,
    archived: 'Archived',
    archivedHint: 'To bring one back, open it and use “Unarchive” in the “…” menu.',
    next: 'Next step',
    teach: 'Teach',
  },
}

function Book({ pupil, open }: { pupil: PupilRecord; open: () => void }) {
  const t = useText(TEXT)
  return (
    <button
      type="button"
      className={styles.slot}
      data-pupil={pupil.color}
      onClick={open}
      aria-label={`${t.open(pupil.name, pupil.topic)}${pupil.doubts.length ? `, ${t.openDoubts(pupil.doubts.length)}` : ''}`}
    >
      <ShelfBook />
    </button>
  )
}

/** The app's home screen, at /app: every pupil in this browser, standing on a shelf. */
export function Shelf() {
  const [pupils, update] = usePupils()
  const [preferences] = usePreferences()
  const [creating, setCreating] = useState(false)
  const router = useRouter()
  const locale = useLocale()
  const t = useText(TEXT)
  if (!pupils) return null
  const shelved = pupils.filter((p) => !p.archived)
  const archived = pupils.filter((p) => p.archived)
  /** One wall shelf of pupils, in the oblique view: the main shelf with "Novo pupilo" at its end, or the archive. */
  const board = (list: PupilRecord[], withNew: boolean) => (
    <div
      className={styles.shelf}
      style={{ '--book': SHELF.book, '--below': SHELF.below, '--cap': SHELF.cap, '--count': list.length + (withNew ? 1 : 0) } as CSSProperties}
    >
      <div className={styles.books}>
        <ShelfBoard wall className={styles.board} />
        {list.map((p) => (
          <Book key={p.id} pupil={p} open={() => router.push(`/pupils/${p.id}`)} />
        ))}
        {withNew && (
          <button type="button" className={styles.new} onClick={() => setCreating(true)} aria-label={t.createOne}>
            <ShelfBook ghost />
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )}
      </div>
      <div className={styles.labels}>
        {list.map((p) => (
          <div key={p.id} className={`${styles.label} small`} data-pupil={p.color}>
            <b>
              <LevelMark level={levelOf(p)} label={locale === 'pt' ? LEVELS[levelOf(p) - 1].name : LEVELS[levelOf(p) - 1].en.name} /> {p.name}
            </b>
            <span className={`muted ${styles.topic}`}>{isExample(p) ? `${t.example} · ${p.topic}` : p.topic}</span>
            {p.doubts.length > 0 && (
              <span className={styles.doubt} title={t.openDoubts(p.doubts.length)}>
                {t.doubts(p.doubts.length)}
              </span>
            )}
          </div>
        ))}
        {withNew && <div className={`${styles.label} small muted`}>{t.create}</div>}
      </div>
    </div>
  )
  const back = shelved.filter((p) => returningDoubts(p)).sort((a, b) => b.doubts.length - a.doubts.length)[0]
  const review = summarise(back ? [back] : shelved).review
  const reviewed = review && pupils.find((p) => p.id === review.id)
  if (!pupils.length)
    return (
      <main>
        <FirstRun
          start={(pupil) => {
            update((all) => [...all, pupil])
            router.push(`/pupils/${pupil.id}`)
          }}
        />
      </main>
    )

  return (
    <Page
      title={t.shelf}
      action={
        <button type="button" className="quiet" onClick={() => setCreating(true)}>
          {t.create}
        </button>
      }
    >
      {review && reviewed && (
        <section className={styles.review} data-pupil={review.color} aria-label={t.review}>
          <div>
            <span className={styles.eyebrow}>{t.review}</span>
            <h2>{review.topic}</h2>
            <p>{t.back(review.name, t.doubts(review.doubts))}</p>
            <Link className="primary" href={`/pupils/${review.id}`}>
              {t.reviewWith(review.name)}
            </Link>
          </div>
          <PupilBook className={styles.still} />
        </section>
      )}

      {preferences.coverFlow ? <CoverFlow pupils={shelved} open={(id) => router.push(`/pupils/${id}`)} /> : board(shelved, true)}

      {archived.length > 0 && (
        <section className={styles.archive} aria-labelledby="archive-title">
          <h2 id="archive-title">{t.archived}</h2>
          <p className="muted small">{t.archivedHint}</p>
          {board(archived, false)}
        </section>
      )}

      <Card title={t.next}>
        <ul className={styles.steps}>
          {shelved.map((p) => (
            <li key={p.id} data-pupil={p.color}>
              <Link className={styles.who} href={`/pupils/${p.id}`}>
                <PupilAvatar pupil={p} className={styles.face} />
                <span>
                  <b>{p.name}</b>
                  <span className="muted small">{missionLine(missionOf(p), p.name, locale)}</span>
                </span>
                <Icon name="chevron" className={styles.chevron} />
              </Link>
              <Link className="quiet" href={`/pupils/${p.id}`}>
                {t.teach}
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      {creating && (
        <CreatePupil
          close={() => setCreating(false)}
          create={(pupil) => {
            update((all) => [...all, pupil])
            router.push(`/pupils/${pupil.id}`)
          }}
        />
      )}
    </Page>
  )
}
