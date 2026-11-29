'use client'

import Link from 'next/link'
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { sealsOf } from '../../lib/achievements'
import { because } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import { knowledgeMap } from '../../lib/map'
import { reducedMotion } from '../../lib/preferences'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { FactMap } from '../map/FactMap'
import { coverColor } from '../pupil/color'
import { stillOf } from '../pupil/stills'
import { OriginMark } from '../voice/OriginMark'
import styles from './Notebook.module.css'

type Entry = { key: string | number; n: number | string; body: React.ReactNode; fresh?: boolean }
type Section = { key: string; label: string; color: string; empty: string; entries: Entry[]; body?: React.ReactNode }

const order = (i: number) => ({ '--i': i }) as CSSProperties

function Guess({ guess, facts }: { guess: Fact; facts: Fact[] }) {
  const [pointed, setPointed] = useState(false)
  const from = guess.from ?? []
  return (
    <div onPointerEnter={() => setPointed(true)} onPointerLeave={() => setPointed(false)}>
      <button
        type="button"
        className={styles.plain}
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
  )
}

/**
 * The notebook, read-only, as a centered modal. Each section is a panel side by side with the next one, which
 * shows cut at the edge: what the pupil already knew, the facts the user taught, its guesses with the facts they
 * came from, the doubts from the last exam, and the sources the user saved. Panels change by clicking the next
 * one, the arrow keys, the marks under the header, or dragging.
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
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [at, setAt] = useState(0)
  const [cover, setCover] = useState('')

  useEffect(() => {
    dialog.current?.showModal()
    title.current?.focus()
    setCover(stillOf(coverColor(pupil.color), sectionsOf(pupil), sealsOf(pupil)))
  }, [pupil])

  const facts = pupil.notebook.filter((f) => !f.from)
  const known = facts.filter((f) => f.prior)
  const taught = facts.filter((f) => !f.prior)
  const guesses = pupil.notebook.filter((f) => f.from)
  const sources = pupil.sources ?? []
  const fact = (f: Fact): Entry => ({
    key: f.n,
    n: f.n,
    body: f.how ? (
      <>
        {f.text}
        <small>
          <OriginMark how={f.how} label />
        </small>
      </>
    ) : (
      f.text
    ),
    fresh: fresh.includes(f.n),
  })
  const sections: Section[] = [
    ...(known.length ? [{ key: 'prior', label: 'Já sabia', color: 'var(--section-facts)', empty: '', entries: known.map((f) => fact(f)) }] : []),
    { key: 'facts', label: 'Fatos', color: 'var(--section-facts)', empty: 'Ainda em branco. Ensine a primeira coisa.', entries: taught.map((f) => fact(f)) },
    {
      key: 'guesses',
      label: 'Palpites',
      color: 'var(--section-guesses)',
      empty: 'Nenhum ainda. Eles aparecem quando ele tira uma conclusão e você confirma.',
      entries: guesses.map((g) => ({ key: g.n, n: g.n, body: <Guess guess={g} facts={facts} /> })),
    },
    {
      key: 'doubts',
      label: 'Dúvidas',
      color: 'var(--section-doubts)',
      empty: 'Nenhuma. Elas aparecem depois de uma prova.',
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
      empty: 'Nenhuma. As fontes que você guardar numa busca aparecem aqui.',
      entries: sources.map((s, i) => ({
        key: s.url,
        n: i + 1,
        body: (
          <>
            <a href={s.url} target="_blank" rel="noopener noreferrer" onClick={opened}>
              {s.title}
            </a>
            <small>{s.snippet}</small>
          </>
        ),
      })),
    },
  ]

  function goTo(i: number) {
    const next = Math.max(0, Math.min(sections.length - 1, i))
    setAt(next)
    const panel = track.current?.children[next] as HTMLElement | undefined
    const smooth = !reducedMotion()
    track.current?.scrollTo({
      left: (panel?.offsetLeft ?? 0) - ((track.current?.clientWidth ?? 0) - (panel?.clientWidth ?? 0)) / 2,
      behavior: smooth ? 'smooth' : 'auto',
    })
  }

  function settle() {
    const box = track.current
    if (!box || drag.current) return
    const middle = box.scrollLeft + box.clientWidth / 2
    const panels = [...box.children] as HTMLElement[]
    const nearest = panels.reduce(
      (best, p, i) =>
        Math.abs(p.offsetLeft + p.clientWidth / 2 - middle) < Math.abs(panels[best].offsetLeft + panels[best].clientWidth / 2 - middle) ? i : best,
      0,
    )
    if (nearest !== at) setAt(nearest)
  }

  const keys = (event: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: sections.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    goTo(to)
  }
  const grab = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !track.current) return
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
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop closes the notebook; Escape already does the same from the keyboard
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="notebook-title"
      onClose={close}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <header className={styles.head}>
        {/* biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise */}
        {cover && <img src={cover} alt="" className={styles.cover} />}
        <h2 id="notebook-title" ref={title} tabIndex={-1}>
          Caderno de {pupil.name}
        </h2>
        <p className="muted small">
          {facts.length} {facts.length === 1 ? 'fato' : 'fatos'} · {guesses.length} {guesses.length === 1 ? 'palpite' : 'palpites'}
        </p>
        <button
          type="button"
          className={`quiet ${styles.print}`}
          onClick={() => {
            printed()
            print()
          }}
        >
          Imprimir folha de estudo
        </button>
        <Link className={styles.full} href={`/pupils/${pupil.id}/notebook`}>
          Abrir o caderno completo
        </Link>
        <button type="button" className={styles.close} aria-label="Fechar" onClick={() => dialog.current?.close()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className={styles.marks} role="tablist" aria-label="Seções do caderno" onKeyDown={keys}>
          {sections.map((s, i) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              id={`tab-${s.key}`}
              aria-selected={i === at}
              aria-controls={`panel-${s.key}`}
              aria-label={s.body ? s.label : `${s.label}, ${s.entries.length}`}
              tabIndex={i === at ? 0 : -1}
              onClick={() => goTo(i)}
            >
              {i === at && s.label}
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
          // biome-ignore lint/a11y/useKeyWithClickEvents: the marks above are the keyboard way to change panels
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
                    <li key={e.key} style={order(j)} data-fresh={e.fresh || undefined}>
                      <span>{e.n}</span>
                      <div>{e.body}</div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="muted">{s.empty}</p>
              ))}
          </section>
        ))}
      </div>
    </dialog>
  )
}
