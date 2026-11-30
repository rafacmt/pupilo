'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type CSSProperties, useState } from 'react'
import { returningDoubts } from '../../lib/doubts'
import { LEVELS, levelOf, MISSIONS, missionOf } from '../../lib/levels'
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

const doubtLabel = (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`)

function Book({ pupil, open }: { pupil: PupilRecord; open: () => void }) {
  return (
    <button
      type="button"
      className={styles.slot}
      data-pupil={pupil.color}
      onClick={open}
      aria-label={`Abrir ${pupil.name}, ${pupil.topic}${pupil.doubts.length ? `, ${doubtLabel(pupil.doubts.length)}` : ''}`}
    >
      <ShelfBook />
    </button>
  )
}

/** The home screen: every pupil in this browser, standing on a shelf. */
export function Shelf() {
  const [pupils, update] = usePupils()
  const [preferences] = usePreferences()
  const [creating, setCreating] = useState(false)
  const router = useRouter()
  if (!pupils) return null
  const shelved = pupils.filter((p) => !p.archived)
  const archived = pupils.filter((p) => p.archived)
  /** One oblique board of pupils: the main shelf with "Novo pupilo" at its end, or the archive. */
  const board = (list: PupilRecord[], withNew: boolean) => (
    <div className={styles.shelf} style={{ '--book': SHELF.book, '--below': SHELF.below } as CSSProperties}>
      <div className={styles.books}>
        <ShelfBoard className={styles.board} />
        {list.map((p) => (
          <Book key={p.id} pupil={p} open={() => router.push(`/pupils/${p.id}`)} />
        ))}
        {withNew && (
          <button type="button" className={styles.new} onClick={() => setCreating(true)} aria-label="Criar um pupilo">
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
              <LevelMark level={levelOf(p)} label={LEVELS[levelOf(p) - 1].name} /> {p.name}
            </b>
            <span className={`muted ${styles.topic}`}>{p.topic}</span>
            {p.doubts.length > 0 && (
              <span className={styles.doubt} title={doubtLabel(p.doubts.length)}>
                {p.doubts.length === 1 ? '1 dúvida' : `${p.doubts.length} dúvidas`}
              </span>
            )}
          </div>
        ))}
        {withNew && <div className={`${styles.label} small muted`}>Novo pupilo</div>}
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
      title="Prateleira"
      line="Cada caderno é um pupilo. Abra um para ensinar ou crie outro."
      action={
        <button type="button" className="quiet" onClick={() => setCreating(true)}>
          Novo pupilo
        </button>
      }
    >
      {review && reviewed && (
        <section className={styles.review} data-pupil={review.color} aria-label="Hora de revisar">
          <div>
            <span className={styles.eyebrow}>Hora de revisar</span>
            <h2>{review.topic}</h2>
            <p>
              {review.name} voltou da prova com {review.doubts === 1 ? '1 dúvida' : `${review.doubts} dúvidas`}.
            </p>
            <Link className="primary" href={`/pupils/${review.id}`}>
              Revisar com {review.name}
            </Link>
          </div>
          <PupilBook className={styles.still} />
        </section>
      )}

      {preferences.coverFlow ? <CoverFlow pupils={shelved} open={(id) => router.push(`/pupils/${id}`)} /> : board(shelved, true)}

      {archived.length > 0 && (
        <section className={styles.archive} aria-labelledby="archive-title">
          <h2 id="archive-title">Arquivados</h2>
          <p className="muted small">Fora da prateleira, com o caderno e as provas guardados. Para trazer um de volta, abra e use “Desarquivar” no menu “…”.</p>
          {board(archived, false)}
        </section>
      )}

      <Card title="Próximo passo" line="Uma sugestão por pupilo. Nada aqui é obrigatório.">
        <ul className={styles.steps}>
          {shelved.map((p) => (
            <li key={p.id} data-pupil={p.color}>
              <Link className={styles.who} href={`/pupils/${p.id}`}>
                <PupilAvatar pupil={p} className={styles.face} />
                <span>
                  <b>{p.name}</b>
                  <span className="muted small">{MISSIONS[missionOf(p)](p.name)}</span>
                </span>
                <Icon name="chevron" className={styles.chevron} />
              </Link>
              <Link className="quiet" href={`/pupils/${p.id}`}>
                Ensinar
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
