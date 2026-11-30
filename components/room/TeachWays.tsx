'use client'

import type { CSSProperties } from 'react'
import { useText } from '../../lib/i18n'
import { Icon } from '../icons'
import { Stationery, type StationeryName } from '../stationery/Stationery'
import styles from './TeachWays.module.css'

type Text = { title: string; ways: { figure: StationeryName; label: string; start: (topic: string) => string }[]; speak: string; speakLine: string }

const TEXT: { pt: Text; en: Text } = {
  pt: {
    title: 'Como você quer me ensinar?',
    ways: [
      { figure: 'cards', label: 'Diga o que é', start: (topic) => `${topic} quer dizer ` },
      { figure: 'eraser', label: 'Dê um exemplo', start: () => 'Um exemplo é ' },
      { figure: 'pencil', label: 'Conte por que acontece', start: () => 'Isso acontece porque ' },
      { figure: 'ruler', label: 'Compare com outra coisa', start: () => 'É parecido com ' },
      { figure: 'pencil', label: 'Conte o passo a passo', start: () => 'Primeiro, ' },
    ],
    speak: 'Ensine falando',
    speakLine: 'O que você falar aparece no campo.',
  },
  en: {
    title: 'How do you want to teach me?',
    ways: [
      { figure: 'cards', label: 'Say what it is', start: (topic) => `${topic} means ` },
      { figure: 'eraser', label: 'Give an example', start: () => 'One example is ' },
      { figure: 'pencil', label: 'Tell why it happens', start: () => 'This happens because ' },
      { figure: 'ruler', label: 'Compare it with something else', start: () => "It's like " },
      { figure: 'pencil', label: 'Go step by step', start: () => 'First, ' },
    ],
    speak: 'Teach by speaking',
    speakLine: 'What you say shows up in the field.',
  },
}

/**
 * Ways of explaining, offered while the notebook is nearly empty: the same moves for every topic, with no content
 * about any of them. A press hands the caller the start of a sentence for the field; nothing is sent. The caller
 * decides when to show it and moves the cursor to the end of the field.
 */
export function TeachWays({ topic, canListen, onPick, onSpeak }: { topic: string; canListen: boolean; onPick: (start: string) => void; onSpeak: () => void }) {
  const t = useText(TEXT)
  return (
    <section className={styles.ways} aria-labelledby="ways-title">
      <h2 id="ways-title">{t.title}</h2>
      <ul>
        {t.ways.map((way, i) => (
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
          <li style={{ '--i': t.ways.length } as CSSProperties}>
            <button type="button" onClick={onSpeak}>
              <Icon name="speak" />
              <span>
                <b>{t.speak}</b>
                <span className="muted small">{t.speakLine}</span>
              </span>
            </button>
          </li>
        )}
      </ul>
    </section>
  )
}
