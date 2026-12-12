'use client'

import { type CSSProperties, type FormEvent, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { clean } from '../../lib/core/notebook'
import { contextOf } from '../../lib/firstRun'
import { useLocale, useText } from '../../lib/i18n'
import type { PupilRecord } from '../../lib/pupils'
import { DiplomaPage } from '../diploma/DiplomaPage'
import { notebookSections } from '../notebook/NotebookSections'
import { Stationery } from '../stationery/Stationery'
import { Button } from '../ui/Button'
import { IconButton } from '../ui/IconButton'
import { Notice } from '../ui/Notice'
import styles from './Notebook.module.css'

const PRINTED = ['facts']
// Below the docking width the panel covers the lesson.
const COVERS = '(max-width: 1279px)'

function useCovers() {
  return useSyncExternalStore(
    (change) => {
      const query = matchMedia(COVERS)
      query.addEventListener('change', change)
      return () => query.removeEventListener('change', change)
    },
    () => matchMedia(COVERS).matches,
    () => false,
  )
}

const TEXT = {
  pt: {
    first: 'Primeira mensagem',
    rewrite: 'Reescrever',
    told: 'O que você contou primeiro',
    rewriteLine: 'Ao salvar, os fatos que vieram deste texto saem do caderno e os do texto novo entram com números novos.',
    failed: 'Não deu para anotar agora. O seu texto continua aqui.',
    cancel: 'Cancelar',
    noting: 'Anotando…',
    save: 'Salvar',
    title: 'Caderno',
    counts: (facts: number, guesses: number) => `${facts} ${facts === 1 ? 'fato' : 'fatos'} · ${guesses} ${guesses === 1 ? 'palpite' : 'palpites'}`,
    close: 'Fechar o caderno',
    tabs: 'Seções do caderno',
  },
  en: {
    first: 'First message',
    rewrite: 'Rewrite',
    told: 'What you said first',
    rewriteLine: 'When you save, the facts that came from this text leave the notebook and the ones from the new text come in with new numbers.',
    failed: "Couldn't note it right now. Your text is still here.",
    cancel: 'Cancel',
    noting: 'Noting…',
    save: 'Save',
    title: 'Notebook',
    counts: (facts: number, guesses: number) => `${facts} ${facts === 1 ? 'fact' : 'facts'} · ${guesses} ${guesses === 1 ? 'guess' : 'guesses'}`,
    close: 'Close the notebook',
    tabs: 'Notebook sections',
  },
}

/** The user's first message to the pupil. Rewriting it notes its facts again, in place of the ones it gave before. */
function useFirstMessage(text: string, rewrite: (text: string) => Promise<boolean>) {
  const t = useText(TEXT)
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
        <h4>{t.first}</h4>
        <p>{text}</p>
        <Button
          variant="quiet"
          onClick={() => {
            setDraft(text)
            requestAnimationFrame(() => document.getElementById('context')?.focus())
          }}
        >
          {t.rewrite}
        </Button>
      </div>
    )
  return (
    <form className={styles.context} onSubmit={submit}>
      <label htmlFor="context">{t.told}</label>
      <p className="muted small">{t.rewriteLine}</p>
      <textarea id="context" value={draft} maxLength={1000} rows={5} onChange={(e) => setDraft(e.target.value)} />
      {failed && <Notice className="small">{t.failed}</Notice>}
      <div className={styles.actions}>
        <Button variant="quiet" onClick={() => setDraft(null)} disabled={busy}>
          {t.cancel}
        </Button>
        <Button variant="primary" type="submit" disabled={busy}>
          {busy ? t.noting : t.save}
        </Button>
      </div>
    </form>
  )
}

/**
 * The notebook, beside the lesson: a panel at the right on a wide screen, a bottom sheet on a phone. Docked from
 * 1280px it is a complementary region and the conversation stays usable beside it; below, it covers the lesson as a
 * modal dialog. One tab per section, from `section` at first: the facts, the guesses, the
 * exams, the diploma, the map and the sources. Escape or the close button closes it, and focus goes back to where it was. "Fatos" opens with the context, the user's first
 * message, which `rewrite` notes again; a fact a lesson noted leads to its message through `seeLesson`.
 */
export function Notebook({
  pupil,
  fresh,
  close,
  openDoubt,
  opened,
  rewrite,
  seeLesson,
  section = 'facts',
  choose,
  focus = true,
}: {
  pupil: PupilRecord
  fresh: number[]
  close: () => void
  openDoubt: (question: string) => void
  opened: () => void
  /** Notes a new context in place of the old one; false when it could not be noted. */
  rewrite: (text: string) => Promise<boolean>
  seeLesson: (n: number) => (() => void) | undefined
  /** The tab shown, kept by the lesson so it can switch it while the panel is open. */
  section?: string
  choose: (section: string) => void
  /** Whether opening moves focus to the panel, as when the user opens it; not when the lesson opens with it. */
  focus?: boolean
}) {
  const title = useRef<HTMLHeadingElement>(null)
  const panel = useRef<HTMLElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const covers = useCovers()
  // Read while rendering, before any effect moves focus into the panel.
  const [opener] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)))
  const movedIn = useRef(false)
  const locale = useLocale()
  const t = TEXT[locale]
  const [name, setName] = useState('')
  const [selected, select] = useState<number | string | null>(null)
  const [printing, setPrinting] = useState(false)
  const context = contextOf(pupil).text
  const firstMessage = useFirstMessage(context, rewrite)
  const sections = notebookSections(
    pupil,
    { fresh, opened, openDoubt, seeLesson, mapSelection: { selected, select }, diploma: <DiplomaPage id={pupil.id} person={name} setPerson={setName} /> },
    locale,
  )
  const current = sections.find((s) => s.key === section) ?? sections[0]
  const panels = sections.filter((s) => s === current || (printing && PRINTED.includes(s.key)))
  const facts = pupil.notebook.filter((f) => !f.from).length
  const guesses = pupil.notebook.length - facts

  useEffect(() => {
    const before = () => flushSync(() => setPrinting(document.documentElement.dataset.print !== 'diploma'))
    const after = () => setPrinting(false)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])

  const closing = useRef(close)
  closing.current = close
  // Once, when it opens: the caller's `close` changes on every render of the lesson.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `focus` is read only when the panel opens
  useEffect(() => {
    // No scroll: the panel is fixed inside the lesson's scroller, which some browsers would scroll sideways to it.
    if (focus) title.current?.focus({ preventScroll: true })
    const esc = (event: globalThis.KeyboardEvent) => {
      // A modal dialog above the panel takes its own Escape; the panel stays open under it.
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog:modal')) closing.current()
    }
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('keydown', esc)
      if (focus || movedIn.current) opener?.focus({ preventScroll: true })
    }
  }, [])

  // Covering the lesson, the panel is a modal dialog: the rest of the page is inert, except its backdrop, which closes
  // it on a click, and any modal dialog already open above it. A layout effect, so the page is no longer inert when
  // the effect above gives focus back on closing.
  useLayoutEffect(() => {
    if (!covers) return
    // Opened without focus (docked, then narrowed, or for printing): focus moves in, as when a dialog opens.
    if (!panel.current?.contains(document.activeElement)) {
      title.current?.focus({ preventScroll: true })
      movedIn.current = true
    }
    const made: HTMLElement[] = []
    for (let inside = panel.current; inside?.parentElement && inside !== document.body; inside = inside.parentElement)
      for (const other of inside.parentElement.children)
        if (other instanceof HTMLElement && other !== inside && other !== backdrop.current && !other.inert && !other.matches('dialog, :has(dialog:modal)')) {
          other.inert = true
          made.push(other)
        }
    return () => {
      for (const other of made) other.inert = false
    }
  }, [covers])

  // Covering the lesson, Tab goes round inside the panel instead of out of the page.
  const trap = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab' || !covers) return
    const inside = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, textarea, [tabindex]')].filter(
      (el) => el.tabIndex >= 0 && el.getClientRects().length > 0,
    )
    const [first, last] = [inside[0], inside.at(-1)]
    if (!first || !last) return
    if (event.shiftKey && (document.activeElement === first || document.activeElement === title.current)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const keys = (event: KeyboardEvent) => {
    const i = sections.indexOf(current)
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: sections.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    const next = sections[(to + sections.length) % sections.length]
    choose(next.key)
    document.getElementById(`notebook-tab-${next.key}`)?.focus({ preventScroll: true })
  }

  return (
    <>
      <div ref={backdrop} className={styles.backdrop} aria-hidden="true" onClick={close} />
      <section
        ref={panel}
        className={styles.panel}
        {...(covers ? { role: 'dialog', 'aria-modal': true } : { role: 'complementary' })}
        aria-labelledby="notebook-title"
        onKeyDown={trap}
      >
        <i className={styles.handle} aria-hidden="true" />
        <header className={styles.head}>
          <Stationery name="cards" size={40} />
          <div>
            <h2 id="notebook-title" ref={title} tabIndex={-1}>
              {t.title}
            </h2>
            <p className="muted small">{t.counts(facts, guesses)}</p>
          </div>
          <IconButton shape="close" label={t.close} onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </IconButton>
        </header>

        <div className={styles.tabs} role="tablist" aria-label={t.tabs} onKeyDown={keys}>
          {sections.map((s) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              id={`notebook-tab-${s.key}`}
              aria-selected={s === current}
              aria-controls={s === current ? `notebook-panel-${s.key}` : undefined}
              tabIndex={s === current ? 0 : -1}
              onClick={() => choose(s.key)}
            >
              {s.mark && <i style={{ '--mark': s.mark } as CSSProperties} aria-hidden="true" />}
              {s.label}
              {s.count !== undefined && <span className="visually-hidden">, {s.count}</span>}
            </button>
          ))}
        </div>

        <div className={styles.body}>
          {panels.map((s) => (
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
              {s.key === 'facts' && context && firstMessage}
              {s.body()}
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
