'use client'

import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { useText } from '../../lib/i18n'
import { reducedMotion } from '../../lib/preferences'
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
      { figure: 'steps', label: 'Conte o passo a passo', start: () => 'Primeiro, ' },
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
      { figure: 'steps', label: 'Go step by step', start: () => 'First, ' },
    ],
    speak: 'Teach by speaking',
    speakLine: 'What you say shows up in the field.',
  },
}

/**
 * Ways of explaining, offered while the notebook is nearly empty: the same moves for every topic, with no content
 * about any of them. A press hands the caller the start of a sentence for the field; nothing is sent. The caller
 * decides when to show it, with `shown`, and moves the cursor to the end of the field. When `shown` turns false the
 * cards fade and their space closes before they go; when they come back the space grows open again.
 */
export function TeachWays({
  topic,
  canListen,
  onPick,
  onSpeak,
  shown,
}: {
  topic: string
  canListen: boolean
  onPick: (start: string) => void
  onSpeak: () => void
  shown: boolean
}) {
  const t = useText(TEXT)
  const [on, setOn] = useState(shown)
  const left = useRef(false)
  useEffect(() => {
    if (shown) setOn(true)
    else if (reducedMotion()) setOn(false)
  }, [shown])
  if (!shown && !on) return null
  const leaving = !shown
  return (
    <section
      className={styles.ways}
      aria-labelledby="ways-title"
      data-closing={leaving ? '' : undefined}
      data-back={left.current ? '' : undefined}
      inert={leaving}
      onTransitionEnd={(e) => {
        if (!leaving || e.target !== e.currentTarget || e.propertyName !== 'opacity') return
        left.current = true
        setOn(false)
      }}
    >
      <div className={styles.inner}>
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
                <Stationery name="mic" className={styles.figure} />
                <span>
                  <b>{t.speak}</b>
                  <span className="muted small">{t.speakLine}</span>
                </span>
              </button>
            </li>
          )}
        </ul>
      </div>
    </section>
  )
}
