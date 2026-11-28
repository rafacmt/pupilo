'use client'

import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { because } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import type { PupilRecord } from '../../lib/pupils'
import styles from './NotebookDrawer.module.css'

type Section = 'facts' | 'guesses' | 'doubts' | 'sources'

const TABS: { key: Section; label: string; color: string; empty: string }[] = [
  { key: 'facts', label: 'Fatos', color: 'var(--section-facts)', empty: 'Ainda em branco. Ensine a primeira coisa.' },
  { key: 'guesses', label: 'Palpites', color: 'var(--section-guesses)', empty: 'Nenhum ainda. Eles aparecem quando ele tira uma conclusão e você confirma.' },
  { key: 'doubts', label: 'Dúvidas', color: 'var(--section-doubts)', empty: 'Nenhuma. Elas aparecem depois de uma prova.' },
  { key: 'sources', label: 'Fontes', color: 'var(--subtle)', empty: 'Nenhuma. As fontes que você guardar numa busca aparecem aqui.' },
]

const order = (i: number) => ({ '--i': i }) as CSSProperties

function Guess({ guess, facts, index }: { guess: Fact; facts: Fact[]; index: number }) {
  const [pointed, setPointed] = useState(false)
  const from = guess.from ?? []
  return (
    <li style={order(index)} onPointerEnter={() => setPointed(true)} onPointerLeave={() => setPointed(false)}>
      <span>{guess.n}</span>
      <div>
        <button
          type="button"
          className={styles.guess}
          aria-pressed={pointed}
          onClick={() => setPointed(!pointed)}
          onFocus={() => setPointed(true)}
          onBlur={() => setPointed(false)}
        >
          Acho que {guess.text}.
        </button>
        <small>{because(from)}</small>
        <ul className={styles.premises}>
          {facts
            .filter((f) => from.includes(f.n))
            .map((f) => (
              <li key={f.n} data-pointed={pointed || undefined}>
                {f.n}. {f.text}
              </li>
            ))}
        </ul>
      </div>
    </li>
  )
}

/**
 * The notebook, read-only, as a page with a tab per section. Facts are what the user taught, guesses what the
 * pupil concluded with the facts they came from, doubts the questions it failed, and sources what the user saved.
 */
export function NotebookDrawer({
  pupil,
  fresh,
  close,
  openDoubt,
}: {
  pupil: PupilRecord
  fresh: number[]
  close: () => void
  openDoubt: (question: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const title = useRef<HTMLHeadingElement>(null)
  const [open, setOpen] = useState<Section>('facts')
  useEffect(() => {
    dialog.current?.showModal()
    title.current?.focus()
  }, [])

  const facts = pupil.notebook.filter((f) => !f.from)
  const guesses = pupil.notebook.filter((f) => f.from)
  const sources = pupil.sources ?? []
  const counts: Record<Section, number> = { facts: facts.length, guesses: guesses.length, doubts: pupil.doubts.length, sources: sources.length }

  function move(event: KeyboardEvent) {
    const at = TABS.findIndex((t) => t.key === open)
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: TABS.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    const next = (to + TABS.length) % TABS.length
    setOpen(TABS[next].key)
    tabs.current[next]?.focus()
  }

  const tab = TABS.find((t) => t.key === open) ?? TABS[0]

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop closes the drawer; Escape already does the same from the keyboard
    <dialog
      ref={dialog}
      className={styles.drawer}
      aria-labelledby="notebook-title"
      onClose={close}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <div className={styles.tabs} role="tablist" aria-orientation="vertical" aria-label="Seções do caderno">
        {TABS.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => {
              tabs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`tab-${t.key}`}
            aria-selected={open === t.key}
            aria-controls="notebook-section"
            tabIndex={open === t.key ? 0 : -1}
            style={{ '--tab': t.color } as CSSProperties}
            onClick={() => setOpen(t.key)}
            onKeyDown={move}
          >
            {t.label} <b>{counts[t.key]}</b>
          </button>
        ))}
      </div>
      <div className={styles.page}>
        <header>
          <div>
            <h2 id="notebook-title" ref={title} tabIndex={-1}>
              Caderno de {pupil.name}
            </h2>
            <p className="muted small">Tudo o que ele sabe está aqui.</p>
          </div>
          <button type="button" className="close" aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <section key={open} id="notebook-section" role="tabpanel" aria-labelledby={`tab-${open}`} className={styles.sheet}>
          {!counts[open] && <p className="muted">{tab.empty}</p>}
          <ol>
            {open === 'facts' &&
              facts.map((f, i) => (
                <li key={f.n} style={order(i)} data-fresh={fresh.includes(f.n) || undefined}>
                  <span>{f.n}</span>
                  <div>{f.text}</div>
                </li>
              ))}
            {open === 'guesses' && guesses.map((g, i) => <Guess key={g.n} guess={g} facts={facts} index={i} />)}
            {open === 'doubts' &&
              pupil.doubts.map((text, i) => (
                <li key={text} style={order(i)}>
                  <span>{i + 1}</span>
                  <div>
                    <button type="button" className={styles.guess} onClick={() => openDoubt(text)}>
                      {text}
                    </button>
                  </div>
                </li>
              ))}
            {open === 'sources' &&
              sources.map((s, i) => (
                <li key={s.url} style={order(i)}>
                  <span>{i + 1}</span>
                  <div>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.title}
                    </a>
                    <small>{s.snippet}</small>
                  </div>
                </li>
              ))}
          </ol>
        </section>
      </div>
    </dialog>
  )
}
