import type { CSSProperties } from 'react'
import styles from './Escola.module.css'

/** A filled line of values over time, with one label per point and the last value marked. */
export function AreaChart({ values, labels, label, last }: { values: number[]; labels: string[]; label: string; last: string }) {
  const w = 640
  const h = 180
  const max = Math.max(1, ...values)
  const x = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * w : w / 2)
  const y = (v: number) => h - (v / max) * (h - 16)
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const end = values.length - 1
  return (
    <figure className={styles.area}>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} preserveAspectRatio="none">
        <path d={`${line} L${w},${h} L0,${h} Z`} className={styles.areaFill} />
        <path d={line} className={styles.areaLine} vectorEffect="non-scaling-stroke" />
        <circle cx={x(end)} cy={y(values[end] ?? 0)} r="5" className={styles.areaDot} vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>
        {labels.map((l) => (
          <span key={l}>{l}</span>
        ))}
        <b className={styles.areaLast}>{last}</b>
      </figcaption>
    </figure>
  )
}

/** A small line with no axis, for a trend beside a number. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const w = 72
  const h = 20
  const max = Math.max(1, ...values)
  const d = values
    .map((v, i) => `${i ? 'L' : 'M'}${((i / Math.max(1, values.length - 1)) * w).toFixed(1)},${(h - (v / max) * (h - 2) - 1).toFixed(1)}`)
    .join(' ')
  return (
    <svg className={styles.spark} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      <path d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export type Part = { value: number; color: string; label: string }

/** One bar split into parts that add up to 1. */
export function StackedBar({ parts, label }: { parts: Part[]; label: string }) {
  return (
    <div className={styles.stacked} role="img" aria-label={label}>
      {parts.map((p) => (
        <i key={p.label} style={{ flexGrow: p.value, background: p.color } as CSSProperties} />
      ))}
    </div>
  )
}

/** The legend of a chart: a dot of each part's colour, its label and its share. */
export function Legend({ parts }: { parts: Part[] }) {
  return (
    <ul className={styles.legend}>
      {parts.map((p) => (
        <li key={p.label}>
          <i style={{ background: p.color }} aria-hidden="true" />
          {p.label} <b>{Math.round(p.value * 100)}%</b>
        </li>
      ))}
    </ul>
  )
}

/** A ring of parts that add up to 1, with the first part's share in the middle. */
export function Donut({ parts, centre, caption }: { parts: Part[]; centre: string; caption: string }) {
  const r = 40
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className={styles.donut}>
      <svg viewBox="0 0 100 100" role="img" aria-label={caption}>
        <circle cx="50" cy="50" r={r} className={styles.donutTrack} />
        {parts.map((p) => {
          const len = p.value * c
          const el = (
            <circle
              key={p.label}
              cx="50"
              cy="50"
              r={r}
              stroke={p.color}
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 50 50)"
            />
          )
          offset += len
          return el
        })}
      </svg>
      <span>
        <b>{centre}</b>
        <small>{caption}</small>
      </span>
    </div>
  )
}

/** A column per item, the tallest in the danger colour, with a dashed line at the mean. */
export function Columns({ items, label, mean }: { items: { id: string; value: number; label: string }[]; label: string; mean: string }) {
  const values = items.map((item) => item.value)
  const max = Math.max(0.01, ...values)
  const avg = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)
  const top = values.indexOf(Math.max(...values))
  return (
    <figure className={styles.columns} role="img" aria-label={label}>
      <div className={styles.columnsPlot}>
        <span className={styles.mean} style={{ bottom: `${(avg / max) * 100}%` }}>
          {mean} {Math.round(avg * 100)}%
        </span>
        {items.map((item, i) => (
          <div key={item.id} className={styles.column} data-top={i === top || undefined}>
            {i === top && <b>{Math.round(item.value * 100)}%</b>}
            <i style={{ height: `${Math.max(4, (item.value / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <figcaption>
        {items.map((item) => (
          <span key={item.id}>{item.label}</span>
        ))}
      </figcaption>
    </figure>
  )
}

/** A half ring filled to `value` (0 to 1), with the share in the middle. */
export function Gauge({ value, caption }: { value: number; caption: string }) {
  const r = 40
  const half = Math.PI * r
  return (
    <div className={styles.gauge}>
      <svg viewBox="0 0 100 56" role="img" aria-label={caption}>
        <path d="M10,50 A40,40 0 0 1 90,50" className={styles.gaugeTrack} />
        <path d="M10,50 A40,40 0 0 1 90,50" className={styles.gaugeFill} strokeDasharray={`${value * half} ${half}`} />
      </svg>
      <b>{Math.round(value * 100)}%</b>
      <small>{caption}</small>
    </div>
  )
}
