'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { sealsOf } from '../../lib/achievements'
import { LEVELS, levelOf } from '../../lib/levels'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { FirstRun } from '../onboarding/FirstRun'
import { coverColor } from '../pupil/color'
import { stillOf } from '../pupil/stills'
import { CreatePupil } from './CreatePupil'
import styles from './Shelf.module.css'

const doubtLabel = (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`)

function Book({ pupil, open }: { pupil: PupilRecord; open: () => void }) {
  return (
    <button
      type="button"
      className={styles.slot}
      onClick={open}
      aria-label={`Abrir ${pupil.name}, ${pupil.topic}${pupil.doubts.length ? `, ${doubtLabel(pupil.doubts.length)}` : ''}`}
    >
      {/* biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise */}
      <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil), sealsOf(pupil))} alt="" />
    </button>
  )
}

/** The home screen: every pupil in this browser, standing on a shelf. */
export function Shelf() {
  const [pupils, update] = usePupils()
  const [creating, setCreating] = useState(false)
  const router = useRouter()
  if (!pupils) return null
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
    <main className={styles.page}>
      <header className={styles.top}>
        <span className={styles.brand}>Pupilo</span>
        <nav className={styles.nav}>
          <Link href="/me">Meu conhecimento</Link>
          <Link href="/about">Como funciona</Link>
          <button type="button" className="primary" onClick={() => setCreating(true)}>
            Novo pupilo
          </button>
        </nav>
      </header>

      <div className={styles.shelf}>
        <div className={styles.books}>
          {pupils.map((p) => (
            <Book key={p.id} pupil={p} open={() => router.push(`/pupils/${p.id}`)} />
          ))}
          <button type="button" className={styles.new} onClick={() => setCreating(true)} aria-label="Criar um pupilo">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
        <div className={styles.labels}>
          {pupils.map((p) => (
            <div key={p.id} className={`${styles.label} small`}>
              <b>
                <LevelMark level={levelOf(p)} label={LEVELS[levelOf(p) - 1].name} /> {p.name}
              </b>
              <span className={`muted ${styles.topic}`}>{p.topic}</span>
              {p.doubts.length > 0 && <span className={styles.doubt}>{doubtLabel(p.doubts.length)}</span>}
            </div>
          ))}
          <div className={`${styles.label} small muted`}>Novo pupilo</div>
        </div>
      </div>

      <footer className={`${styles.foot} small`}>
        <Link href="/preferences">Preferências</Link>
        <Link href="/privacy">Privacidade</Link>
      </footer>

      {creating && (
        <CreatePupil
          close={() => setCreating(false)}
          create={(pupil) => {
            update((all) => [...all, pupil])
            router.push(`/pupils/${pupil.id}`)
          }}
        />
      )}
    </main>
  )
}
