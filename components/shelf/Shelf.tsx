'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useRef, useState } from 'react'
import { wornBy } from '../../lib/achievements'
import { tap } from '../../lib/haptic'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { useBadges, usePreferences, usePupils } from '../../lib/storage'
import { Icon } from '../icon/Icon'
import { FirstRun } from '../onboarding/FirstRun'
import { coverColor } from '../pupil/color'
import { Snore, ThoughtBubble, Whistle } from '../pupil/Pupil'
import { paintStill, stillOf } from '../pupil/stills'
import { useLiveStills } from '../pupil/useLiveStills'
import { type Act, facesOf, useActs } from './acts'
import { ArchiveFlow, CoverFlow } from './CoverFlow'
import styles from './Shelf.module.css'

const NONE: PupilRecord[] = []

const doubtLabel = (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`)
const doubtBadge = (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`)

function Book({ pupil, act, open }: { pupil: PupilRecord; act?: Act; open: () => void }) {
  const badges = useBadges()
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
      <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil), wornBy(pupil, badges))} alt="" />
      <canvas width={384} height={516} />
      <ThoughtBubble open={act === 'wondering'} icon="doubt" />
      <Whistle open={act === 'whistling'} />
      <Snore open={act === 'sleepy'} />
    </button>
  )
}

/**
 * The archived pupils, lying on their side with the spine and its name toward the user. A click on a spine turns that
 * pupil to show its cover and the "Desarquivar" button; one pupil is shown at a time.
 */
function Archive({ pupils, unarchive }: { pupils: PupilRecord[]; unarchive: (id: string) => void }) {
  const badges = useBadges()
  const [shown, setShown] = useState<string | null>(null)
  return (
    <section className={styles.shelf} aria-label="Arquivados">
      <h2 className={`small muted ${styles.heading}`}>Arquivados</h2>
      <div className={styles.books}>
        {pupils.map((p) => {
          const open = p.id === shown
          return (
            <button
              key={p.id}
              type="button"
              className={styles.spine}
              data-pupil={p.color}
              data-open={open || undefined}
              aria-expanded={open}
              aria-label={`${p.name}, ${p.topic}`}
              onClick={() => {
                tap()
                setShown(open ? null : p.id)
              }}
            >
              {open ? (
                // biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise
                <img src={stillOf(coverColor(p.color), sectionsOf(p), wornBy(p, badges))} alt="" />
              ) : (
                <span>{p.name}</span>
              )}
            </button>
          )
        })}
      </div>
      <div className={styles.labels}>
        {pupils.map((p) =>
          p.id === shown ? (
            <div key={p.id} className={`${styles.label} small`}>
              <b>{p.name}</b>
              <span className={`muted ${styles.topic}`}>{p.topic}</span>
              <button
                type="button"
                className={`tint ${styles.unarchive}`}
                onClick={() => {
                  tap()
                  setShown(null)
                  unarchive(p.id)
                }}
              >
                <Icon name="unarchive" />
                Desarquivar
              </button>
            </div>
          ) : (
            <div key={p.id} className={styles.spineLabel} />
          ),
        )}
      </div>
    </section>
  )
}

/** The home screen: every pupil in this browser, standing on a shelf, and the archived ones on a shelf below. */
export function Shelf() {
  const [pupils, update] = usePupils()
  const [{ coverFlow }] = usePreferences()
  const router = useRouter()
  const books = useRef<HTMLDivElement>(null)
  const badges = useBadges()
  const onShelf = useMemo(() => (coverFlow || !pupils ? NONE : pupils.filter((p) => !p.archived)), [pupils, coverFlow])
  const acts = useActs(onShelf)
  useLiveStills(books, onShelf, facesOf(acts), (canvas, pupil, _, pose) =>
    paintStill(canvas, coverColor(pupil.color), sectionsOf(pupil), 0, wornBy(pupil, badges), pose),
  )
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

  const shelved = pupils.filter((p) => !p.archived)
  const archived = pupils.filter((p) => p.archived)
  const unarchive = (id: string) =>
    update((all) =>
      all.map((p) => {
        if (p.id !== id) return p
        const { archived: _, ...rest } = p
        return rest
      }),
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
        <CoverFlow pupils={shelved} open={(id) => router.push(`/pupils/${id}`)} />
      ) : (
        <div className={styles.shelf}>
          <div className={styles.books} ref={books}>
            {shelved.map((p) => (
              <Book key={p.id} pupil={p} act={acts[p.id]} open={() => router.push(`/pupils/${p.id}`)} />
            ))}
            <Link href="/pupils/new" className={`tint ${styles.new}`} aria-label="Criar um pupilo">
              <Icon name="add" />
            </Link>
          </div>
          <div className={styles.labels}>
            {shelved.map((p) => (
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

      {archived.length > 0 && (coverFlow ? <ArchiveFlow pupils={archived} unarchive={unarchive} /> : <Archive pupils={archived} unarchive={unarchive} />)}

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
