'use client'

import Link from 'next/link'
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import type { PupilRecord } from '../../lib/pupils'
import { notebookSections } from '../notebook/NotebookSections'
import { Empty } from '../shell/Card'
import { Stationery } from '../stationery/Stationery'
import styles from './Notebook.module.css'

const PRINTED = ['prior', 'facts', 'sources']

/**
 * The notebook, read-only, beside the lesson: a panel at the right on a wide screen, a bottom sheet on a phone. The
 * conversation stays usable beside it. One tab per section, the same sections as the notebook page. Escape or the
 * close button closes it, and focus goes back to where it was.
 */
export function Notebook({
  pupil,
  fresh,
  close,
  openDoubt,
  opened,
  printed,
}: {
  pupil: PupilRecord
  fresh: number[]
  close: () => void
  openDoubt: (question: string) => void
  opened: () => void
  printed: () => void
}) {
  const title = useRef<HTMLHeadingElement>(null)
  const sections = notebookSections(pupil, { fresh, opened, openDoubt })
  const [at, setAt] = useState('facts')
  const current = sections.find((s) => s.key === at) ?? sections[0]
  const facts = pupil.notebook.filter((f) => !f.from).length
  const guesses = pupil.notebook.length - facts

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    title.current?.focus()
    const esc = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) close()
    }
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('keydown', esc)
      back?.focus()
    }
  }, [close])

  const keys = (event: KeyboardEvent) => {
    const i = sections.indexOf(current)
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: sections.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    const next = sections[(to + sections.length) % sections.length]
    setAt(next.key)
    document.getElementById(`notebook-tab-${next.key}`)?.focus()
  }

  return (
    <section className={styles.panel} role="dialog" aria-labelledby="notebook-title">
      <i className={styles.handle} aria-hidden="true" />
      <header className={styles.head}>
        <Stationery name="cards" size={40} />
        <div>
          <h2 id="notebook-title" ref={title} tabIndex={-1}>
            Caderno
          </h2>
          <p className="muted small">
            {facts} {facts === 1 ? 'fato' : 'fatos'} · {guesses} {guesses === 1 ? 'palpite' : 'palpites'}
          </p>
        </div>
        <button type="button" className="close" aria-label="Fechar o caderno" onClick={close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Seções do caderno" onKeyDown={keys}>
        {sections.map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            id={`notebook-tab-${s.key}`}
            aria-selected={s === current}
            aria-controls={`notebook-panel-${s.key}`}
            tabIndex={s === current ? 0 : -1}
            onClick={() => setAt(s.key)}
          >
            {s.mark && <i style={{ '--mark': s.mark } as CSSProperties} aria-hidden="true" />}
            {s.label}
            {s.count !== undefined && <span className={styles.hidden}>, {s.count}</span>}
          </button>
        ))}
      </div>

      <div className={styles.body}>
        {sections.map((s) => (
          <div
            key={s.key}
            id={`notebook-panel-${s.key}`}
            role="tabpanel"
            aria-labelledby={`notebook-tab-${s.key}`}
            className={styles.section}
            data-current={s === current || undefined}
            data-printed={PRINTED.includes(s.key) || undefined}
          >
            <h3>{s.label}</h3>
            {s.line && <p className="muted small">{s.line}</p>}
            {s.empty ? (
              <Empty icon={<Stationery name={s.key === 'guesses' ? 'pencil' : 'cards'} size={40} />} title="Nada aqui ainda" text={s.empty} />
            ) : (
              s.body
            )}
          </div>
        ))}
      </div>

      <footer className={styles.foot}>
        <button
          type="button"
          className="quiet"
          onClick={() => {
            printed()
            print()
          }}
        >
          Imprimir folha
        </button>
        <Link className="quiet" href={`/pupils/${pupil.id}/notebook`}>
          Caderno completo
        </Link>
      </footer>
    </section>
  )
}
