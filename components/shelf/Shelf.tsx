'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { tap } from '../../lib/haptic'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { HowItWorks } from '../onboarding/HowItWorks'
import { coverColor } from '../pupil/color'
import { stillOf } from '../pupil/stills'
import { CreatePupil } from './CreatePupil'
import styles from './Shelf.module.css'

const doubtLabel = (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`)
const doubtBadge = (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`)

function Book({ pupil, open }: { pupil: PupilRecord; open: () => void }) {
  return (
    <button
      type="button"
      className={styles.slot}
      onClick={() => {
        tap()
        open()
      }}
      data-tip={`${pupil.name}, ${pupil.topic}`}
      aria-label={`Abrir ${pupil.name}, ${pupil.topic}${pupil.doubts.length ? `, ${doubtLabel(pupil.doubts.length)}` : ''}`}
    >
      {/* biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise */}
      <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil))} alt="" />
    </button>
  )
}

/** The home screen: every pupil in this browser, standing on a shelf. */
export function Shelf() {
  const [pupils, update] = usePupils()
  const [creating, setCreating] = useState(false)
  const router = useRouter()
  if (!pupils) {
    return (
      <main className={styles.page} aria-busy="true">
        <header className={styles.top}>
          <span className={styles.brand}>Pupilo</span>
          <span className={`skeleton ${styles.waitNav}`} />
        </header>
        <div className={styles.shelf}>
          <div className={styles.books}>
            <span className={`skeleton ${styles.wait}`} />
            <span className={`skeleton ${styles.wait}`} />
            <span className={`skeleton ${styles.wait}`} />
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <span className={styles.brand}>Pupilo</span>
        <nav className={styles.nav}>
          <Link href="/me" className="tint">
            Seu Conhecimento
          </Link>
          <Link href="/about" className="tint">
            Como Funciona
          </Link>
          {pupils.length > 0 && (
            <button type="button" className="primary" onClick={() => setCreating(true)}>
              Novo Pupilo
            </button>
          )}
        </nav>
      </header>

      <div className={styles.shelf}>
        <div className={styles.books}>
          {pupils.map((p) => (
            <Book key={p.id} pupil={p} open={() => router.push(`/pupils/${p.id}`)} />
          ))}
          <button type="button" className={`tint ${styles.new}`} onClick={() => setCreating(true)} aria-label="Criar um pupilo">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
        <div className={styles.labels}>
          {pupils.map((p) => (
            <div key={p.id} className={`${styles.label} small`}>
              <b>{p.name}</b>
              <span className={`muted ${styles.topic}`}>{p.topic}</span>
              {p.doubts.length > 0 && <span className={styles.doubt}>{doubtBadge(p.doubts.length)}</span>}
            </div>
          ))}
          <div className={`${styles.label} small muted`}>Novo Pupilo</div>
        </div>
      </div>

      {pupils.length === 0 && (
        <div className="empty">
          <span className="empty-mark">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11" />
            </svg>
          </span>
          <h1>Sua Prateleira Está Vazia</h1>
          <p className="muted">Um pupilo começa sem saber nada. Você ensina e os especialistas o testam.</p>
          <button type="button" className="primary" onClick={() => setCreating(true)}>
            Criar Pupilo
          </button>
        </div>
      )}

      {pupils.length === 0 && <HowItWorks />}

      <footer className={`${styles.foot} small`}>
        <Link href="/privacy" className="tint">
          Privacidade
        </Link>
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
