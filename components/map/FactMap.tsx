'use client'

import type { CSSProperties } from 'react'
import { useText } from '../../lib/i18n'
import type { KnowledgeMap } from '../../lib/map'
import { OriginMark } from '../voice/OriginMark'
import styles from './FactMap.module.css'
import { layoutOf } from './layout'

const at = (x: number, y: number) => ({ left: `${(x + 1) * 50}%`, top: `${(y + 1) * 50}%` }) as CSSProperties
const list = (numbers: number[]) => numbers.join(', ').replace(/, (\d+)$/, ' e $1')
const listEn = (numbers: number[]) => numbers.join(', ').replace(/, (\d+)$/, ' and $1')

const TEXT = {
  pt: {
    empty: 'O mapa aparece quando você ensinar o primeiro fato.',
    kind: (guess: boolean): string => (guess ? 'Palpite' : 'Fato'),
    open: 'Pergunta em aberto',
    guess: (text: string) => `Acho que ${text}.`,
    came: (from: number[]) => `Veio ${from.length === 1 ? 'do fato' : 'dos fatos'} ${list(from)}.`,
    shares: (term: string, numbers: number[]) => `Divide “${term}” com ${numbers.length === 1 ? 'o fato' : 'os fatos'} ${list(numbers)}.`,
    summary: (facts: number, links: number) =>
      `${facts} ${facts === 1 ? 'fato' : 'fatos'} · ${links} ${links === 1 ? 'ligação' : 'ligações'}. Toque em um número para ler.`,
    taught: 'Ensinado',
    guessLegend: 'Palpite',
    spoken: 'Falado',
    pasted: 'Colado',
  },
  en: {
    empty: 'The map shows up when you teach the first fact.',
    kind: (guess: boolean) => (guess ? 'Guess' : 'Fact'),
    open: 'Open question',
    guess: (text: string) => `I think ${text}.`,
    came: (from: number[]) => `Came from ${from.length === 1 ? 'fact' : 'facts'} ${listEn(from)}.`,
    shares: (term: string, numbers: number[]) => `Shares “${term}” with ${numbers.length === 1 ? 'fact' : 'facts'} ${listEn(numbers)}.`,
    summary: (facts: number, links: number) =>
      `${facts} ${facts === 1 ? 'fact' : 'facts'} · ${links} ${links === 1 ? 'link' : 'links'}. Tap a number to read it.`,
    taught: 'Taught',
    guessLegend: 'Guess',
    spoken: 'Spoken',
    pasted: 'Pasted',
  },
}

/**
 * The notebook drawn as a map. Each number is a fact; a line joins two facts that share a taught term, or a guess
 * and the facts it came from. Open exam questions sit on the rim with no line: a line would hint at the answer.
 * Selecting a number shows its text under the map. `fresh` are the numbers just added, which enter gently.
 */
export function FactMap({
  map,
  fresh = [],
  selected,
  select,
}: {
  map: KnowledgeMap
  fresh?: number[]
  selected: number | string | null
  select: (key: number | string | null) => void
}) {
  const t = useText(TEXT)
  const { capacity, nodes, open } = layoutOf(map)
  const place = new Map(nodes.map((p) => [p.n, p]))
  const fact = typeof selected === 'number' ? map.facts.find((f) => f.n === selected) : undefined
  const question = typeof selected === 'string' ? selected : undefined
  const touching = map.edges.filter((e) => e.from === selected || e.to === selected)
  const byTerm = new Map<string, number[]>()
  for (const e of touching) {
    if (e.kind !== 'term') continue
    const term = e.terms.join(', ')
    byTerm.set(term, [...(byTerm.get(term) ?? []), e.from === selected ? e.to : e.from])
  }
  const taught = map.facts.filter((f) => !f.from).length
  const dense = map.edges.length > 2 * map.facts.length
  const pick = (key: number | string) => select(selected === key ? null : key)

  if (!map.facts.length && !map.open.length) return <p className="muted">{t.empty}</p>

  return (
    <figure className={styles.map}>
      <div className={styles.field} data-capacity={capacity} data-dense={dense || undefined}>
        <svg viewBox="-1 -1 2 2" aria-hidden="true">
          {map.edges.map((e) => {
            const a = place.get(e.from)
            const b = place.get(e.to)
            if (!a || !b) return null
            const lit = e.from === selected || e.to === selected
            return (
              <line
                key={`${e.kind}-${e.from}-${e.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                data-kind={e.kind}
                data-lit={lit || undefined}
                data-dim={(selected !== null && !lit) || undefined}
                data-fresh={fresh.includes(e.from) || fresh.includes(e.to) || undefined}
              />
            )
          })}
        </svg>
        {nodes.map((p) => {
          const entry = map.facts.find((f) => f.n === p.n)
          return (
            <button
              key={p.n}
              type="button"
              className={styles.node}
              style={at(p.x, p.y)}
              data-kind={p.kind}
              data-how={entry?.how}
              data-fresh={fresh.includes(p.n) || undefined}
              aria-pressed={selected === p.n}
              aria-label={`${t.kind(p.kind === 'guess')} ${p.n}: ${entry?.text}`}
              onClick={() => pick(p.n)}
            >
              {p.n}
            </button>
          )
        })}
        {open.map((q) => (
          <button
            key={q.text}
            type="button"
            className={styles.node}
            style={at(q.x, q.y)}
            data-kind="open"
            aria-pressed={selected === q.text}
            aria-label={`${t.open}: ${q.text}`}
            onClick={() => pick(q.text)}
          >
            ?
          </button>
        ))}
      </div>

      <figcaption className={styles.detail} aria-live="polite">
        {fact ? (
          <>
            <span className={styles.kind}>
              {t.kind(Boolean(fact.from))} {fact.n}
              {fact.how && <OriginMark how={fact.how} label />}
            </span>
            <p>{fact.from ? t.guess(fact.text) : fact.text}</p>
            {fact.from && <p className="muted small">{t.came(fact.from)}</p>}
            {[...byTerm].map(([term, numbers]) => (
              <p key={term} className="muted small">
                {t.shares(term, numbers)}
              </p>
            ))}
          </>
        ) : question ? (
          <>
            <span className={styles.kind}>{t.open}</span>
            <p>{question}</p>
          </>
        ) : (
          <p className="muted">{t.summary(taught, map.edges.length)}</p>
        )}
      </figcaption>

      <ul className={`${styles.legend} small muted`}>
        <li data-kind="taught">{t.taught}</li>
        <li data-kind="guess">{t.guessLegend}</li>
        <li data-kind="open">{t.open}</li>
        <li data-kind="taught" data-how="spoken">
          {t.spoken}
        </li>
        <li data-kind="taught" data-how="pasted">
          {t.pasted}
        </li>
      </ul>
    </figure>
  )
}
