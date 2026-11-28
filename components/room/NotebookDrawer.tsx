'use client'

import { useEffect, useRef } from 'react'
import { because } from '../../lib/core/lines'
import type { PupilRecord } from '../../lib/pupils'
import styles from './NotebookDrawer.module.css'

type Entry = { n: number | string; text: string; note?: string; href?: string }

function Part({ title, dot, entries, empty }: { title: string; dot: string; entries: Entry[]; empty: string }) {
  return (
    <section className={styles.part}>
      <h3 style={{ '--dot': dot } as React.CSSProperties}>
        {title} · {entries.length}
      </h3>
      {entries.length ? (
        <ol>
          {entries.map((e) => (
            <li key={e.n}>
              <span>{e.n}</span>
              <span>
                {e.href ? (
                  <a href={e.href} target="_blank" rel="noopener noreferrer">
                    {e.text}
                  </a>
                ) : (
                  e.text
                )}
                {e.note && <small>{e.note}</small>}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted">{empty}</p>
      )}
    </section>
  )
}

/** The notebook, read-only, in a side drawer: everything the pupil knows, its guesses and the doubts from the last exam. */
export function NotebookDrawer({ pupil, close }: { pupil: PupilRecord; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const facts = pupil.notebook.filter((f) => !f.from).map((f) => ({ n: f.n, text: f.text }))
  const guesses = pupil.notebook.filter((f) => f.from).map((f) => ({ n: f.n, text: `Acho que ${f.text}.`, note: f.from && because(f.from) }))
  const doubts = pupil.doubts.map((text, i) => ({ n: i + 1, text }))
  const sources = (pupil.sources ?? []).map((s, i) => ({ n: i + 1, text: s.title, note: s.snippet, href: s.url }))

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop closes the drawer; Escape already does the same from the keyboard
    <dialog
      ref={dialog}
      className={styles.drawer}
      aria-labelledby="notebook-title"
      onClose={close}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <div className={styles.leaf}>
        <header>
          <div>
            <h2 id="notebook-title">Caderno de {pupil.name}</h2>
            <p className="muted small">Tudo o que ele sabe está aqui.</p>
          </div>
          <button type="button" className="close" aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <div className={styles.scroll}>
          <Part title="Fatos" dot="var(--section-facts)" entries={facts} empty="Ainda em branco. Ensine a primeira coisa." />
          <Part
            title="Palpites"
            dot="var(--section-guesses)"
            entries={guesses}
            empty="Nenhum ainda. Eles aparecem quando ele tira uma conclusão e você confirma."
          />
          <Part title="Dúvidas" dot="var(--section-doubts)" entries={doubts} empty="Nenhuma. Elas aparecem depois de uma prova." />
          {sources.length > 0 && <Part title="Fontes" dot="var(--muted)" entries={sources} empty="" />}
        </div>
      </div>
    </dialog>
  )
}
