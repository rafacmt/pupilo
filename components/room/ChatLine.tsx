'use client'

import type { ReactNode } from 'react'
import type { Box } from '../../lib/core/look'
import { useText } from '../../lib/i18n'
import type { Message } from '../../lib/pupils'
import { Pill } from '../shell/Pill'
import { DrawingImage } from './Drawing'
import type { LogItem } from './examLog'
import styles from './Room.module.css'

const TEXT = {
  pt: {
    you: 'Você',
    system: 'Sistema',
    yourDrawing: 'Seu desenho',
    partOfDrawing: 'Parte do seu desenho',
    viewOriginal: 'Ver no desenho original',
  },
  en: {
    you: 'You',
    system: 'System',
    yourDrawing: 'Your drawing',
    partOfDrawing: 'Part of your drawing',
    viewOriginal: 'View in the original drawing',
  },
}

/** One line of the conversation: the note chip that opens the notebook at the facts it names, or a bubble from the user, the pupil or the app. */
export function ChatLine({
  message: m,
  at: i,
  box,
  referenced,
  previous,
  face,
  pupilName,
  setFresh,
  setReading,
}: {
  message: Extract<Message, { text: string }>
  at: number
  box: Box | undefined
  referenced: Message | null
  previous: LogItem | undefined
  face: ReactNode
  pupilName: string
  setFresh: (facts: number[]) => void
  setReading: (reading: { section: string; focus: boolean }) => void
}) {
  const t = useText(TEXT)
  return m.from === 'noted' ? (
    <button
      id={`message-${i}`}
      type="button"
      className={styles.noted}
      aria-label={`${t.system}: ${m.text}`}
      aria-haspopup="dialog"
      onClick={() => {
        const named = (m.text.match(/\d+/g) ?? []).map(Number)
        setFresh(named)
        setReading({ section: 'facts', focus: true })
        requestAnimationFrame(() => document.getElementById(`fact-${named[0]}`)?.scrollIntoView({ block: 'center' }))
      }}
    >
      <Pill tone="pupil" dot="var(--pupil)">
        {m.text}
      </Pill>
    </button>
  ) : (
    <article id={`message-${i}`} className={styles[m.from]} aria-label={m.from === 'me' ? t.you : m.from === 'pupil' ? pupilName : t.system}>
      {m.from === 'pupil' && !(previous?.kind === 'message' && previous.message.from === 'pupil') && face}
      {referenced && 'drawing' in referenced && referenced.drawing && (
        <a className={styles.drawingLink} href={`#message-${m.replyToDrawing}`}>
          {referenced.from === 'pupil' ? t.partOfDrawing : t.yourDrawing}
        </a>
      )}
      {m.drawing && !box && <DrawingImage className={styles.drawing} src={m.drawing} alt={m.from === 'me' ? t.yourDrawing : t.partOfDrawing} />}
      {m.drawing && box && (
        <span className={styles.drawingFrame}>
          {/* biome-ignore lint/performance/noImgElement: the user's drawing is an inline image */}
          <img className={styles.drawing} src={m.drawing} alt={m.from === 'me' ? t.yourDrawing : t.partOfDrawing} />
          <span className={styles.region} style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }} />
        </span>
      )}
      <p>{m.text}</p>
      {m.from === 'pupil' && m.drawingPart && (
        <a className={styles.drawingLink} href={`#message-${m.drawingPart.source}`}>
          {t.viewOriginal}
        </a>
      )}
    </article>
  )
}
