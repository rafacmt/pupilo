'use client'

import type { FormEvent, RefObject } from 'react'
import { useText } from '../../lib/i18n'
import type { Message, PupilRecord } from '../../lib/pupils'
import { Icon } from '../icons'
import { IconButton } from '../ui/IconButton'
import { DrawingImage } from './Drawing'
import styles from './Room.module.css'
import type { useVoice } from './useVoice'

/** The longest message the turn route takes. The field stops typing and pasting here, and dictation is cut here too. */
export const MESSAGE_MAX = 500
/** From this length the hint counts the characters, so a long message does not stop without warning. */
const COUNT_FROM = 450

const TEXT = {
  pt: {
    replyingToPart: 'Respondendo sobre esta parte',
    stopReplyingToPart: 'Parar de responder sobre esta parte',
    preparing: 'Preparando a prova…',
    inExam: (name: string) => `${name} está fazendo a prova. Você volta a ensinar no fim.`,
    hearing: 'Ouvindo…',
    starting: 'Ligando o microfone…',
    explainDrawing: (name: string) => `Explique o desenho para ${name}…`,
    ownWords: 'Explique com as suas palavras',
    teachSomething: (name: string) => `Ensine algo para ${name}…`,
    fieldOff: 'Campo de mensagem desativado durante a prova',
    yourMessage: 'Sua mensagem',
    attached: 'Desenho anexado',
    removeDrawing: 'Tirar o desenho',
    changeDrawing: 'Trocar o desenho',
    draw: 'Desenhar',
    send: 'Enviar',
    stopListening: 'Parar de ouvir',
    speak: 'Falar',
    closedHint: 'O caderno e as fontes abrem depois que você enviar.',
    hint: 'Ele só aprende o que você explicar.',
    closedBookToggle: 'Sem consulta',
    count: (n: number) => `${n} de ${MESSAGE_MAX} caracteres`,
    full: `Chegou a ${MESSAGE_MAX} caracteres. Envie e continue na próxima mensagem.`,
  },
  en: {
    replyingToPart: 'Replying to this part',
    stopReplyingToPart: 'Stop replying to this part',
    preparing: 'Preparing the exam…',
    inExam: (name: string) => `${name} is taking the exam. You can teach again at the end.`,
    hearing: 'Listening…',
    starting: 'Turning on the microphone…',
    explainDrawing: (name: string) => `Explain the drawing to ${name}…`,
    ownWords: 'Explain it in your own words',
    teachSomething: (name: string) => `Teach ${name} something…`,
    fieldOff: 'Message field turned off during the exam',
    yourMessage: 'Your message',
    attached: 'Attached drawing',
    removeDrawing: 'Remove the drawing',
    changeDrawing: 'Change the drawing',
    draw: 'Draw',
    send: 'Send',
    stopListening: 'Stop listening',
    speak: 'Speak',
    closedHint: 'The notebook and the sources open after you send.',
    hint: 'It only learns what you explain.',
    closedBookToggle: 'Closed book',
    count: (n: number) => `${n} of ${MESSAGE_MAX} characters`,
    full: `You reached ${MESSAGE_MAX} characters. Send this and go on in the next message.`,
  },
}

/** The lesson's field, docked under the conversation: the message, an attached drawing or crop, the microphone, send, and the hint with "Sem consulta". */
export function Composer({
  pupil,
  save,
  send,
  input,
  before,
  voice,
  draft,
  setDraft,
  pasted,
  setPasted,
  setSpokenDraft,
  setWriting,
  drawing,
  setDrawing,
  drawingQuestion,
  canDraw,
  openDrawing,
  examRunning,
  busy,
  doubtOpen,
  introduced,
  keyboard,
  speaking,
  preparing,
  closedBook,
  headOnly,
}: {
  pupil: PupilRecord
  save: (next: PupilRecord) => void
  send: (event: FormEvent) => void
  input: RefObject<HTMLInputElement | null>
  before: RefObject<string>
  voice: ReturnType<typeof useVoice>
  draft: string
  setDraft: (draft: string) => void
  pasted: number
  setPasted: (pasted: number) => void
  setSpokenDraft: (spoken: boolean) => void
  setWriting: (writing: boolean) => void
  drawing: string | null | undefined
  setDrawing: (next: string | null) => void
  drawingQuestion: Extract<Message, { text: string }> | null
  canDraw: boolean
  openDrawing: () => void
  examRunning: boolean
  busy: boolean
  doubtOpen: boolean
  introduced: boolean
  keyboard: boolean
  speaking: boolean
  preparing: boolean
  closedBook: boolean
  headOnly: boolean
}) {
  const t = useText(TEXT)
  return (
    <div className={styles.dock}>
      <form
        id="composer"
        className={styles.composer}
        onSubmit={send}
        // Pressing a composer button keeps focus in the field: a blur brings the phone menu bar back and moves the button out from under the finger mid-tap.
        onPointerDown={(e) => {
          if (e.target !== input.current && (e.target as HTMLElement).closest('button')) e.preventDefault()
        }}
        data-hidden={!introduced || undefined}
        data-keyboard={keyboard || undefined}
        data-speaking={speaking || undefined}
      >
        {drawingQuestion && !drawing && !examRunning && (
          <div className={styles.attached}>
            <a href={`#message-${pupil.drawingQuestion}`} title={t.replyingToPart}>
              {/* biome-ignore lint/performance/noImgElement: the crop is an inline image */}
              <img src={drawingQuestion.drawing} alt={t.replyingToPart} />
            </a>
            <button type="button" aria-label={t.stopReplyingToPart} onClick={() => save({ ...pupil, drawingQuestion: undefined })}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        )}
        {drawing && (
          <div className={styles.attached}>
            <DrawingImage src={drawing} alt={t.attached} />
            <button type="button" aria-label={t.removeDrawing} onClick={() => setDrawing(null)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        )}
        <input
          ref={input}
          onFocus={() => setWriting(true)}
          onBlur={() => setWriting(false)}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            if (!e.target.value) {
              setPasted(0)
              setSpokenDraft(false)
            }
          }}
          onPaste={(e) => setPasted(pasted + e.clipboardData.getData('text').length)}
          maxLength={MESSAGE_MAX}
          autoComplete="off"
          placeholder={
            examRunning
              ? t.inExam(pupil.name)
              : voice.listening
                ? voice.hearing
                  ? t.hearing
                  : t.starting
                : drawing
                  ? t.explainDrawing(pupil.name)
                  : doubtOpen
                    ? t.ownWords
                    : t.teachSomething(pupil.name)
          }
          disabled={examRunning}
          aria-label={examRunning ? t.fieldOff : t.yourMessage}
        />
        {canDraw && (
          <IconButton
            shape="round"
            disabled={busy || examRunning || voice.listening}
            onClick={openDrawing}
            label={drawing ? t.changeDrawing : t.draw}
            title={drawing ? t.changeDrawing : t.draw}
          >
            <Icon name="draw" />
          </IconButton>
        )}
        {speaking && draft.trim() && !voice.listening && (
          <IconButton type="submit" shape="round" className={styles.send} disabled={busy || examRunning} label={t.send}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </IconButton>
        )}
        {voice.canListen && (speaking || voice.listening || !draft.trim()) ? (
          <IconButton
            shape={voice.listening ? 'round' : 'icon'}
            className={voice.listening ? styles.send : styles.mic}
            data-listening={voice.hearing || undefined}
            data-mic
            disabled={busy || examRunning}
            onClick={() => {
              if (!voice.listening) before.current = draft.trim()
              voice.listen()
            }}
            aria-pressed={voice.listening}
            label={voice.listening ? t.stopListening : t.speak}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {voice.listening ? (
                <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
              ) : (
                <path d="M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3" />
              )}
            </svg>
          </IconButton>
        ) : (
          <IconButton type="submit" shape="round" className={styles.send} disabled={busy || examRunning || !draft.trim()} label={t.send}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </IconButton>
        )}
      </form>
      <p className={`muted small ${styles.hint}`} data-hidden={!introduced || undefined} aria-live="polite">
        {preparing
          ? t.preparing
          : (voice.stopped ??
            (draft.length >= MESSAGE_MAX ? t.full : draft.length >= COUNT_FROM ? t.count(draft.length) : closedBook ? t.closedHint : t.hint))}{' '}
        <button type="button" className={styles.toggle} aria-pressed={headOnly} onClick={() => save({ ...pupil, headOnly: !headOnly })}>
          {t.closedBookToggle}
        </button>
      </p>
    </div>
  )
}
