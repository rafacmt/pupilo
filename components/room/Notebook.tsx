'use client'

import Link from 'next/link'
import { type CSSProperties, type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { clean } from '../../lib/core/notebook'
import { contextOf } from '../../lib/firstRun'
import type { PupilRecord } from '../../lib/pupils'
import { notebookSections } from '../notebook/NotebookSections'
import { Empty } from '../shell/Card'
import { Stationery } from '../stationery/Stationery'
import styles from './Notebook.module.css'

const PRINTED = ['facts', 'sources']

/** The user's first message to the pupil. Rewriting it notes its facts again, in place of the ones it gave before. */
function Context({ text, rewrite }: { text: string; rewrite: (text: string) => Promise<boolean> }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next = clean(draft ?? '')
    if (!next || next === text) return setDraft(null)
    setBusy(true)
    setFailed(false)
    const ok = await rewrite(next)
    setBusy(false)
    if (ok) setDraft(null)
    else setFailed(true)
  }

  if (draft === null)
    return (
      <div className={styles.context}>
        <h4>Contexto</h4>
        <p>{text}</p>
        <button type="button" className="quiet" onClick={() => setDraft(text)}>
          Reescrever
        </button>
      </div>
    )
  return (
    <form className={styles.context} onSubmit={submit}>
      <label htmlFor="context">O que você contou primeiro</label>
      <p className="muted small">Ao salvar, os fatos que vieram deste texto saem do caderno e os do texto novo entram com números novos.</p>
      {/* biome-ignore lint/a11y/noAutofocus: the field opens because the user asked to rewrite it */}
      <textarea id="context" value={draft} maxLength={1000} rows={5} autoFocus onChange={(e) => setDraft(e.target.value)} />
      {failed && (
        <p className="small" role="alert">
          Não deu para anotar agora. O seu texto continua aqui.
        </p>
      )}
      <div className={styles.actions}>
        <button type="button" className="quiet" onClick={() => setDraft(null)} disabled={busy}>
          Cancelar
        </button>
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Anotando…' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}

/**
 * The notebook, beside the lesson: a panel at the right on a wide screen, a bottom sheet on a phone. The
 * conversation stays usable beside it. One tab per section, from `section` at first: the facts, the guesses, the
 * exams, the diploma, the map and the sources. Escape or the close button closes it, and focus goes back to where it was. "Fatos" opens with the context, the user's first
 * message, which `rewrite` notes again; a fact a lesson noted leads to its message through `seeLesson`.
 */
export function Notebook({
  pupil,
  fresh,
  close,
  openDoubt,
  opened,
  printed,
  rewrite,
  seeLesson,
  section = 'facts',
  focus = true,
}: {
  pupil: PupilRecord
  fresh: number[]
  close: () => void
  openDoubt: (question: string) => void
  opened: () => void
  printed: () => void
  /** Notes a new context in place of the old one; false when it could not be noted. */
  rewrite: (text: string) => Promise<boolean>
  seeLesson: (n: number) => (() => void) | undefined
  section?: string
  /** Whether opening moves focus to the panel, as when the user opens it; not when the lesson opens with it. */
  focus?: boolean
}) {
  const title = useRef<HTMLHeadingElement>(null)
  const sections = notebookSections(pupil, { fresh, opened, openDoubt, seeLesson })
  const context = contextOf(pupil).text
  const [at, setAt] = useState(section)
  const current = sections.find((s) => s.key === at) ?? sections[0]
  const facts = pupil.notebook.filter((f) => !f.from).length
  const guesses = pupil.notebook.length - facts

  const closing = useRef(close)
  closing.current = close
  // Once, when it opens: the caller's `close` changes on every render of the lesson.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `focus` is read only when the panel opens
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    if (focus) title.current?.focus()
    const esc = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) closing.current()
    }
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('keydown', esc)
      if (focus) back?.focus()
    }
  }, [])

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
            data-key={s.key}
            data-current={s === current || undefined}
            data-printed={PRINTED.includes(s.key) || undefined}
          >
            <h3>{s.label}</h3>
            {s.key === 'facts' && context && <Context text={context} rewrite={rewrite} />}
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
        <Link className="quiet" href={`/pupils/${pupil.id}/sheet`}>
          Folha para o professor
        </Link>
      </footer>
    </section>
  )
}
