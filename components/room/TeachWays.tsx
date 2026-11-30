import type { CSSProperties } from 'react'
import { Icon } from '../icons'
import { Stationery, type StationeryName } from '../stationery/Stationery'
import styles from './TeachWays.module.css'

const WAYS: { figure: StationeryName; label: string; start: (topic: string) => string }[] = [
  { figure: 'cards', label: 'Diga o que é', start: (topic) => `${topic} quer dizer ` },
  { figure: 'eraser', label: 'Dê um exemplo', start: () => 'Um exemplo é ' },
  { figure: 'pencil', label: 'Conte por que acontece', start: () => 'Isso acontece porque ' },
  { figure: 'ruler', label: 'Compare com outra coisa', start: () => 'É parecido com ' },
  { figure: 'pencil', label: 'Conte o passo a passo', start: () => 'Primeiro, ' },
]

/**
 * Ways of explaining, offered while the notebook is nearly empty: the same moves for every topic, with no content
 * about any of them. A press hands the caller the start of a sentence for the field; nothing is sent. The caller
 * decides when to show it and moves the cursor to the end of the field.
 */
export function TeachWays({ topic, canListen, onPick, onSpeak }: { topic: string; canListen: boolean; onPick: (start: string) => void; onSpeak: () => void }) {
  return (
    <section className={styles.ways} aria-labelledby="ways-title">
      <h2 id="ways-title">Como você quer me ensinar?</h2>
      <ul>
        {WAYS.map((way, i) => (
          <li key={way.label} style={{ '--i': i } as CSSProperties}>
            <button type="button" onClick={() => onPick(way.start(topic))}>
              <Stationery name={way.figure} className={styles.figure} />
              <span>
                <b>{way.label}</b>
                <span className="muted small">{way.start(topic).trimEnd()}…</span>
              </span>
            </button>
          </li>
        ))}
        {canListen && (
          <li style={{ '--i': WAYS.length } as CSSProperties}>
            <button type="button" onClick={onSpeak}>
              <Icon name="speak" />
              <span>
                <b>Ensine falando</b>
                <span className="muted small">O que você falar aparece no campo.</span>
              </span>
            </button>
          </li>
        )}
      </ul>
    </section>
  )
}
