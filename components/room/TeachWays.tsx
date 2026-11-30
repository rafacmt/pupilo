import type { CSSProperties } from 'react'
import { type ICONS, Icon } from '../icons'
import styles from './TeachWays.module.css'

const WAYS: { icon: keyof typeof ICONS; label: string; start: (topic: string) => string }[] = [
  { icon: 'sayWhat', label: 'Diga o que é', start: (topic) => `${topic} quer dizer ` },
  { icon: 'example', label: 'Dê um exemplo', start: () => 'Um exemplo é ' },
  { icon: 'why', label: 'Conte por que acontece', start: () => 'Isso acontece porque ' },
  { icon: 'compare', label: 'Compare com outra coisa', start: () => 'É parecido com ' },
  { icon: 'steps', label: 'Conte o passo a passo', start: () => 'Primeiro, ' },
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
          <li key={way.icon} style={{ '--i': i } as CSSProperties}>
            <button type="button" onClick={() => onPick(way.start(topic))}>
              <Icon name={way.icon} />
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
                <span className="muted small">O microfone escreve no campo.</span>
              </span>
            </button>
          </li>
        )}
      </ul>
    </section>
  )
}
