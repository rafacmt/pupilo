'use client'

import { type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { clean, type Fact } from '../../lib/core/notebook'
import { contextOf } from '../../lib/firstRun'
import { tap } from '../../lib/haptic'
import { knowledgeMap } from '../../lib/map'
import { reducedMotion } from '../../lib/preferences'
import type { PupilRecord } from '../../lib/pupils'
import { useDialog } from '../dialog/useDialog'
import { Icon } from '../icon/Icon'
import { FactMap } from '../map/FactMap'
import { OriginMark } from '../voice/OriginMark'
import styles from './Notebook.module.css'

type Entry = { key: string | number; n: number | string; body: React.ReactNode; fresh?: boolean; id?: string }
type Section = { key: string; label: string; color: string; empty: string; entries: Entry[]; body?: React.ReactNode; action?: React.ReactNode }

const STAGGERED = 'notebook-staggered'
const order = (i: number) => ({ '--i': i }) as CSSProperties

function Guess({ guess, facts, show }: { guess: Fact; facts: Fact[]; show: (n: number) => void }) {
  const [pointed, setPointed] = useState(false)
  const from = guess.from ?? []
  return (
    <div onPointerEnter={() => setPointed(true)} onPointerLeave={() => setPointed(false)}>
      <button
        type="button"
        className={`${styles.plain} ${styles.guess}`}
        aria-pressed={pointed}
        onClick={() => setPointed(!pointed)}
        onFocus={() => setPointed(true)}
        onBlur={() => setPointed(false)}
      >
        Acho que {guess.text}.
      </button>
      <small>Por causa de:</small>
      <ul className={styles.premises}>
        {facts
          .filter((f) => from.includes(f.n))
          .map((f) => (
            <li key={f.n}>
              <button type="button" className={styles.premise} data-pointed={pointed || undefined} onClick={() => show(f.n)}>
                {f.n}. {f.text}
              </button>
            </li>
          ))}
      </ul>
    </div>
  )
}

/** The user's first message to the pupil. Rewriting it notes its facts again, in place of the ones it gave before. */
function Context({ text, rewrite }: { text: string; rewrite?: (text: string) => Promise<boolean> }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next = clean(draft ?? '')
    if (!rewrite || !next || next === text) return setDraft(null)
    setBusy(true)
    setFailed(false)
    const ok = await rewrite(next)
    setBusy(false)
    if (ok) setDraft(null)
    else setFailed(true)
  }

  if (draft === null)
    return (
      <>
        {text ? <p className={styles.context}>{text}</p> : <p className="muted">Nenhum contexto.</p>}
        {rewrite && (
          <button type="button" className={`quiet ${styles.find}`} onClick={() => setDraft(text)}>
            <Icon name="edit" />
            {text ? 'Editar Contexto' : 'Escrever Contexto'}
          </button>
        )}
      </>
    )
  return (
    <form className={styles.contextForm} onSubmit={submit}>
      <label className="field">
        <span className="label">O que você contou primeiro ao pupilo</span>
        <textarea
          className="input"
          value={draft}
          maxLength={1000}
          // biome-ignore lint/a11y/noAutofocus: the field opens because the user asked to edit it
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <small>Ao salvar, os fatos que vieram deste texto são anotados de novo.</small>
      {failed && <p className="notice">Não consegui anotar. Tente de novo.</p>}
      <div className={styles.contextActions}>
        <button type="button" className="quiet" onClick={() => setDraft(null)} disabled={busy}>
          Cancelar
        </button>
        <button type="submit" className="primary" aria-busy={busy}>
          {busy ? 'Anotando…' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}

/**
 * The notebook as a centered modal. Each section is a panel side by side with the next one, which shows cut at
 * the edge: the user's first message, which can be rewritten, the facts the user taught, its guesses with the
 * facts they came from, the doubts from the last exam, and the sources the user saved. Panels change by clicking the next
 * one, the arrow keys, the tabs under the header, or dragging.
 */
export function Notebook({
  pupil,
  fresh,
  showing = [],
  close,
  openDoubt,
  findSource,
  seeLesson,
  rewriteContext,
  voice,
}: {
  pupil: PupilRecord
  fresh: number[]
  /** Facts or guesses to scroll to and light up once the notebook opens; the first one ends in view. */
  showing?: number[]
  close: () => void
  /** The pupil's voice, muted or not. Its button shows here only on a phone, where the room has no room for it. */
  voice?: { muted: boolean; toggle: () => void }
  openDoubt: (question: string) => void
  findSource?: () => void
  /** Closes the notebook on the message that taught fact `n`; nothing when no lesson noted it. */
  seeLesson?: (n: number) => (() => void) | undefined
  /** Notes a new context in place of the old one; false when it could not be noted. */
  rewriteContext?: (text: string) => Promise<boolean>
}) {
  const { dismiss, props, ref: sheet } = useDialog(close)
  const head = useRef<HTMLElement>(null)
  const pull = useRef<{ id: number; y: number; moved: boolean; last: number; lastAt: number; speed: number } | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [at, setAt] = useState(0)
  const [stagger] = useState(() => {
    try {
      return !sessionStorage.getItem(STAGGERED)
    } catch {
      return true
    }
  })

  useEffect(() => title.current?.focus(), [])

  useEffect(() => {
    try {
      sessionStorage.setItem(STAGGERED, '1')
    } catch {}
  }, [])

  useEffect(() => {
    const box = tabs.current
    const tab = box?.children[at] as HTMLElement | undefined
    if (box && tab) box.scrollTo({ left: tab.offsetLeft - (box.clientWidth - tab.clientWidth) / 2 })
  }, [at])

  const facts = pupil.notebook.filter((f) => !f.from)
  const guesses = pupil.notebook.filter((f) => f.from)
  const sources = pupil.sources ?? []
  const fact = (f: Fact): Entry => {
    const go = seeLesson?.(f.n)
    const text = go ? (
      <button
        type="button"
        className={styles.plain}
        data-tip="Ver na conversa"
        onClick={() => {
          go()
          dismiss()
        }}
      >
        {f.text}
      </button>
    ) : (
      f.text
    )
    return {
      key: f.n,
      n: f.n,
      body: f.how ? (
        <>
          {text}
          <small className={styles.origin}>
            <OriginMark how={f.how} label />
          </small>
        </>
      ) : (
        text
      ),
      fresh: fresh.includes(f.n),
      id: `fact-${f.n}`,
    }
  }
  const sections: Section[] = [
    {
      key: 'context',
      label: 'Contexto',
      color: 'var(--subtle)',
      empty: '',
      entries: [],
      body: <Context text={contextOf(pupil).text} rewrite={rewriteContext} />,
    },
    { key: 'facts', label: 'Fatos', color: 'var(--section-facts)', empty: 'Nenhum fato ensinado.', entries: facts.map((f) => fact(f)) },
    {
      key: 'guesses',
      label: 'Palpites',
      color: 'var(--section-guesses)',
      empty: 'Nenhum palpite confirmado.',
      entries: guesses.map((g) => ({ key: g.n, n: g.n, body: <Guess guess={g} facts={facts} show={show} />, id: `fact-${g.n}` })),
    },
    {
      key: 'doubts',
      label: 'Dúvidas',
      color: 'var(--section-doubts)',
      empty: 'Nenhuma dúvida aberta.',
      entries: pupil.doubts.map((text, i) => ({
        key: text,
        n: i + 1,
        body: (
          <button type="button" className={styles.plain} onClick={() => openDoubt(text)}>
            {text}
          </button>
        ),
      })),
    },
    {
      key: 'map',
      label: 'Mapa',
      color: 'var(--subtle)',
      empty: '',
      entries: [],
      body: <FactMap map={knowledgeMap(pupil.notebook, pupil.doubts)} fresh={fresh} />,
    },
    {
      key: 'sources',
      label: 'Fontes',
      color: 'var(--subtle)',
      empty: 'Nenhuma fonte guardada.',
      entries: sources.map((s, i) => ({
        key: s.url,
        n: i + 1,
        body: (
          <>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.title}
            </a>
            <small>{s.snippet}</small>
          </>
        ),
      })),
      action: findSource && (
        <button type="button" className={`quiet ${styles.find}`} onClick={findSource}>
          <Icon name="travel_explore" />
          Buscar Fontes
        </button>
      ),
    },
  ]

  // On a phone the notebook is a sheet: pulled down by its top, past a quarter of its height or quickly, it closes.
  function pullFrom(e: PointerEvent) {
    const box = sheet.current?.getBoundingClientRect()
    const bottom = head.current?.getBoundingClientRect().bottom
    if (!box || !bottom || !matchMedia('(max-width: 480px)').matches) return
    if (e.clientY < box.top || e.clientY > bottom) return
    pull.current = { id: e.pointerId, y: e.clientY, moved: false, last: e.clientY, lastAt: e.timeStamp, speed: 0 }
  }

  function pullTo(e: PointerEvent) {
    const p = pull.current
    const dialog = sheet.current
    if (!p || !dialog || e.pointerId !== p.id) return
    const dy = e.clientY - p.y
    if (!p.moved) {
      if (dy < -8) pull.current = null
      if (dy < 8) return
      p.moved = true
      dialog.setPointerCapture(e.pointerId)
    }
    dialog.style.translate = `0 ${Math.max(0, dy)}px`
    const speed = (e.clientY - p.last) / Math.max(1, e.timeStamp - p.lastAt)
    pull.current = { ...p, last: e.clientY, lastAt: e.timeStamp, speed }
  }

  function letGo(e: PointerEvent) {
    const p = pull.current
    const dialog = sheet.current
    pull.current = null
    if (!p?.moved || !dialog) return
    const dy = e.clientY - p.y
    if (e.type === 'pointerup' && (dy > dialog.offsetHeight / 4 || p.speed > 0.5)) return dismiss()
    dialog.style.transition = 'translate var(--duration-base) var(--ease-out)'
    dialog.style.translate = ''
    dialog.addEventListener('transitionend', () => dialog.style.removeProperty('transition'), { once: true })
  }

  function goTo(i: number) {
    const next = Math.max(0, Math.min(sections.length - 1, i))
    setAt(next)
    const panel = track.current?.children[next] as HTMLElement | undefined
    const smooth = !reducedMotion()
    const first = track.current?.firstElementChild as HTMLElement | undefined
    track.current?.scrollTo({
      left: (panel?.offsetLeft ?? 0) - (first?.offsetLeft ?? 0),
      behavior: smooth ? 'smooth' : 'auto',
    })
  }

  function show(n: number) {
    const i = sections.findIndex((s) => s.entries.some((e) => e.id === `fact-${n}`))
    if (i < 0) return
    goTo(i)
    const panel = track.current?.children[i] as HTMLElement | undefined
    const entry = panel?.querySelector<HTMLElement>(`#fact-${n}`)
    if (!panel || !entry) return
    const heading = panel.querySelector('h3')?.offsetHeight ?? 0
    panel.scrollTo({ top: entry.offsetTop - heading, behavior: reducedMotion() ? 'auto' : 'smooth' })
    entry.removeAttribute('data-shown')
    void entry.offsetWidth
    entry.setAttribute('data-shown', '')
    entry.focus({ preventScroll: true })
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once, when the notebook opens
  useEffect(() => {
    for (const n of showing.toReversed()) show(n)
  }, [])

  function settle() {
    const box = track.current
    if (!box || drag.current) return
    const panels = [...box.children] as HTMLElement[]
    const left = (p: HTMLElement) => Math.abs(p.offsetLeft - panels[0].offsetLeft - box.scrollLeft)
    const nearest = panels.reduce((best, p, i) => (left(p) < left(panels[best]) ? i : best), 0)
    if (nearest !== at) setAt(nearest)
  }

  const keys = (event: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: sections.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    goTo(to)
    ;(tabs.current?.children[Math.max(0, Math.min(sections.length - 1, to))] as HTMLElement | undefined)?.focus()
  }
  const grab = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !track.current || (event.target as HTMLElement).closest('textarea')) return
    drag.current = { x: event.clientX, left: track.current.scrollLeft }
    setDragging(true)
  }
  const move = (event: PointerEvent) => {
    if (drag.current && track.current) track.current.scrollLeft = drag.current.left - (event.clientX - drag.current.x)
  }
  const drop = () => {
    if (!drag.current) return
    drag.current = null
    setDragging(false)
    settle()
    goTo(at)
  }

  return (
    <dialog
      {...props}
      className={styles.dialog}
      aria-labelledby="notebook-title"
      onPointerDown={(e) => {
        props.onPointerDown(e)
        pullFrom(e)
      }}
      onPointerMove={pullTo}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <header ref={head} className={styles.head}>
        <span className={styles.cover} style={{ color: `var(--pupil-${pupil.color})` }}>
          <Icon name="book_2_filled" />
        </span>
        <h2 id="notebook-title" ref={title} tabIndex={-1}>
          Caderno de {pupil.name}
        </h2>
        <div className={styles.tools}>
          {voice && (
            <button
              type="button"
              className={`close ${styles.close} ${styles.mute}`}
              onClick={voice.toggle}
              aria-pressed={!voice.muted}
              aria-label={voice.muted ? 'Ligar Voz' : 'Desligar Voz'}
            >
              <Icon name={voice.muted ? 'volume_off' : 'volume_up'} />
            </button>
          )}
          <button
            type="button"
            className={`close ${styles.close}`}
            aria-label="Imprimir folha"
            data-tip="Imprimir"
            data-tip-place="below"
            onClick={() => print()}
          >
            <Icon name="print" />
          </button>
        </div>
        <button type="button" className={`close ${styles.close}`} aria-label="Fechar" onClick={dismiss}>
          <Icon name="close" />
        </button>
        <div ref={tabs} className={styles.tabs} role="tablist" aria-label="Seções do caderno" onKeyDown={keys}>
          {sections.map((s, i) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              className={`tint ${styles.tab}`}
              id={`tab-${s.key}`}
              aria-selected={i === at}
              aria-controls={`panel-${s.key}`}
              aria-label={s.body ? s.label : `${s.label}, ${s.entries.length}`}
              tabIndex={i === at ? 0 : -1}
              onClick={() => {
                tap()
                goTo(i)
              }}
            >
              {s.label}
              {!s.body && <span>{s.entries.length}</span>}
            </button>
          ))}
        </div>
      </header>

      <div
        ref={track}
        className={styles.track}
        onScroll={settle}
        onPointerDown={grab}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerLeave={drop}
        data-dragging={dragging || undefined}
      >
        {sections.map((s, i) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the tabs above are the keyboard way to change panels
          <section
            key={s.key}
            id={`panel-${s.key}`}
            role="tabpanel"
            aria-labelledby={`tab-${s.key}`}
            className={styles.panel}
            data-current={i === at || undefined}
            data-unprinted={s.key === 'guesses' || s.key === 'doubts' || s.key === 'map' || undefined}
            data-map={s.key === 'map' || undefined}
            style={{ '--section': s.color } as CSSProperties}
            onClick={() => i !== at && goTo(i)}
          >
            <h3>
              {s.label} {!s.body && <b>{s.entries.length}</b>}
            </h3>
            {s.body ??
              (s.entries.length ? (
                <ol>
                  {s.entries.map((e, j) => (
                    <li key={e.key} id={e.id} tabIndex={e.id ? -1 : undefined} style={order(stagger ? j : 0)} data-fresh={e.fresh || undefined}>
                      <span className={styles.n}>{e.n}</span>
                      <div>{e.body}</div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="muted">{s.empty}</p>
              ))}
            {s.action}
          </section>
        ))}
      </div>
    </dialog>
  )
}
