'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { tap } from '../../lib/haptic'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { Icon } from '../icon/Icon'
import { FirstRun } from '../onboarding/FirstRun'
import { coverColor } from '../pupil/color'
import { Snore, ThoughtBubble, Whistle } from '../pupil/Pupil'
import { stillOf } from '../pupil/stills'
import { useLiveStills } from '../pupil/useLiveStills'
import { type Act, facesOf, useActs } from './acts'
import { CoverFlow } from './CoverFlow'
import styles from './Shelf.module.css'

const NONE: PupilRecord[] = []

const doubtLabel = (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`)
const doubtBadge = (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`)

function Book({ pupil, act, open }: { pupil: PupilRecord; act?: Act; open: () => void }) {
  return (
    <button
      type="button"
      className={styles.slot}
      data-acting={act}
      onClick={() => {
        tap()
        open()
      }}
      aria-label={`Abrir ${pupil.name}, ${pupil.topic}${pupil.doubts.length ? `, ${doubtLabel(pupil.doubts.length)}` : ''}`}
    >
      {/* biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise */}
      <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil))} alt="" />
      <canvas />
      <ThoughtBubble open={act === 'wondering'} icon="doubt" />
      <Whistle open={act === 'whistling'} />
      <Snore open={act === 'sleepy'} />
    </button>
  )
}

/** The home screen: every pupil in this browser, standing on a shelf. */
export function Shelf() {
  const [pupils, update] = usePupils()
  const [{ coverFlow }] = usePreferences()
  const router = useRouter()
  const books = useRef<HTMLDivElement>(null)
  const onShelf = coverFlow ? NONE : (pupils ?? NONE)
  const acts = useActs(onShelf)
  useLiveStills(books, onShelf, facesOf(acts))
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
          <Link href="/me" className="tint">
            Seu Conhecimento
          </Link>
          <Link href="/pupils/new" className="primary">
            Novo Pupilo
          </Link>
        </nav>
      </header>

      {coverFlow ? (
        <CoverFlow pupils={pupils} open={(id) => router.push(`/pupils/${id}`)} />
      ) : (
        <div className={styles.shelf}>
          <div className={styles.books} ref={books}>
            {pupils.map((p) => (
              <Book key={p.id} pupil={p} act={acts[p.id]} open={() => router.push(`/pupils/${p.id}`)} />
            ))}
            <Link href="/pupils/new" className={`tint ${styles.new}`} aria-label="Criar um pupilo">
              <Icon name="add" />
            </Link>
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
      )}

      <footer className={`${styles.foot} small`}>
        <Link href="/about" className="tint">
          Como Funciona
        </Link>
        <Link href="/preferences" className="tint">
          Preferências
        </Link>
        <Link href="/privacy" className="tint">
          Privacidade
        </Link>
      </footer>
    </main>
  )
}
