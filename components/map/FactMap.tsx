'use client'

import { type CSSProperties, useState } from 'react'
import type { KnowledgeMap } from '../../lib/map'
import { OriginMark } from '../voice/OriginMark'
import styles from './FactMap.module.css'
import { layoutOf } from './layout'

const at = (x: number, y: number) => ({ left: `${(x + 1) * 50}%`, top: `${(y + 1) * 50}%` }) as CSSProperties
const list = (numbers: number[]) => numbers.join(', ').replace(/, (\d+)$/, ' e $1')

/**
 * The notebook drawn as a map. Each number is a fact; a line joins two facts that share a taught term, or a guess
 * and the facts it came from. Open exam questions sit on the rim with no line: a line would hint at the answer.
 * Selecting a number shows its text under the map. `fresh` are the numbers just added, which enter gently.
 */
export function FactMap({ map, fresh = [] }: { map: KnowledgeMap; fresh?: number[] }) {
  const [selected, setSelected] = useState<number | string | null>(null)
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
  const pick = (key: number | string) => setSelected(selected === key ? null : key)

  if (!map.facts.length && !map.open.length) return <p className="muted">Nenhum fato ensinado.</p>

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
              aria-label={`${p.kind === 'guess' ? 'Palpite' : 'Fato'} ${p.n}: ${entry?.text}`}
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
            aria-label={`Pergunta em aberto: ${q.text}`}
            onClick={() => pick(q.text)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9.5 9a2.5 2.5 0 115 0c0 1.5-2.5 2-2.5 3.5M12 17h.01" />
            </svg>
          </button>
        ))}
      </div>

      <figcaption className={styles.detail} aria-live="polite">
        {fact ? (
          <>
            <span className={styles.kind}>
              {fact.from ? 'Palpite' : fact.prior ? 'Já Sabia' : 'Fato'} {fact.n}
              {fact.how && <OriginMark how={fact.how} label />}
            </span>
            <p>{fact.from ? `Acho que ${fact.text}.` : fact.text}</p>
            {fact.from && (
              <p className="muted small">
                Veio {fact.from.length === 1 ? 'do fato' : 'dos fatos'} {list(fact.from)}.
              </p>
            )}
            {[...byTerm].map(([term, numbers]) => (
              <p key={term} className="muted small">
                Divide “{term}” com {numbers.length === 1 ? 'o fato' : 'os fatos'} {list(numbers)}.
              </p>
            ))}
          </>
        ) : question ? (
          <>
            <span className={styles.kind}>Pergunta em Aberto</span>
            <p>{question}</p>
          </>
        ) : (
          <p className="muted">
            {taught} {taught === 1 ? 'fato' : 'fatos'} · {map.edges.length} {map.edges.length === 1 ? 'ligação' : 'ligações'}
          </p>
        )}
      </figcaption>

      <ul className={`${styles.legend} small muted`}>
        <li data-kind="taught">Ensinado</li>
        <li data-kind="prior">Já Sabia</li>
        <li data-kind="guess">Palpite</li>
        <li data-kind="open">Pergunta em Aberto</li>
        <li data-kind="taught" data-how="spoken">
          Falado
        </li>
        <li data-kind="taught" data-how="pasted">
          Colado
        </li>
      </ul>
    </figure>
  )
}
