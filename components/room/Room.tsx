'use client'

import Link from 'next/link'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import type { PupilEvent } from '../../lib/core/events'
import { type Line, spoken } from '../../lib/core/lines'
import type { Move } from '../../lib/core/moves'
import type { Fact } from '../../lib/core/notebook'
import { type Message, type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { type ExamOutcome, ExamStage } from './ExamStage'
import { NotebookDrawer } from './NotebookDrawer'
import styles from './Room.module.css'
import { SourceSearch } from './SourceSearch'

type TurnReply = { notebook: Fact[]; added: number[]; move: Move | null; lines: Line[]; events: PupilEvent[] }

const noted = (reply: TurnReply): Message[] =>
  reply.added.length
    ? [
        {
          from: 'noted',
          text: `Anotado no caderno · ${reply.added.map((n) => `${reply.notebook.find((f) => f.n === n)?.from ? 'palpite' : 'fato'} ${n}`).join(', ')}`,
        },
      ]
    : []

/** When each part of the first-visit introduction shows, in ms: the three lines of the greeting, then the message field. */
const INTRO = [1300, 1900, 2500, 3100]

const greeting = (p: PupilRecord) => [`Oi! Eu sou ${p.name}.`, `Quero virar especialista em ${p.topic}.`, 'Ainda não sei nada. Me ensina?']

/** The classroom: a conversation with one pupil, its notebook in a drawer, and the exam. */
export function Room({ id, search }: { id: string; search: boolean }) {
  const [pupils, update] = usePupils()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reading, setReading] = useState(false)
  const [examining, setExamining] = useState(false)
  const [searching, setSearching] = useState(false)
  const [fresh, setFresh] = useState<number[]>([])
  const [keyboard, setKeyboard] = useState(false)
  const character = useRef<PupilHandle>(null)
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [shown, setShown] = useState(0)
  const started = useRef(false)
  const pupil = pupils?.find((p) => p.id === id)
  const welcome = pupil?.chat.length === 0
  const introduced = shown === INTRO.length
  const save = (next: PupilRecord) => update((all) => all.map((p) => (p.id === next.id ? next : p)))
  const messages = pupil?.chat.length

  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls to the newest message whenever one is added or the pupil starts thinking
  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight)
  }, [messages, busy])

  useEffect(() => {
    if (!pupil || started.current) return
    started.current = true
    if (pupil.chat.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(INTRO.length)
    character.current?.play(['pupil.arrived'])
    const timers = INTRO.map((at, i) => setTimeout(() => setShown(i + 1), at))
    const skip = () => {
      for (const timer of timers) clearTimeout(timer)
      setShown(INTRO.length)
    }
    addEventListener('pointerdown', skip, { once: true })
    addEventListener('keydown', skip, { once: true })
    return () => {
      for (const timer of timers) clearTimeout(timer)
      removeEventListener('pointerdown', skip)
      removeEventListener('keydown', skip)
    }
  }, [pupil])

  useEffect(() => {
    const byKey = (e: KeyboardEvent) => e.key === 'Tab' && setKeyboard(true)
    const byPointer = () => setKeyboard(false)
    addEventListener('keydown', byKey)
    addEventListener('pointerdown', byPointer)
    return () => {
      removeEventListener('keydown', byKey)
      removeEventListener('pointerdown', byPointer)
    }
  }, [])

  useEffect(() => {
    if (introduced && welcome) input.current?.focus()
  }, [introduced, welcome])

  if (!pupils) return null
  if (!pupil)
    return (
      <main className={styles.missing}>
        <h1>Esse pupilo não mora neste navegador.</h1>
        <Link className="primary" href="/">
          Ir para a prateleira
        </Link>
      </main>
    )

  async function send(event: FormEvent) {
    event.preventDefault()
    const message = draft.trim().replace(/\s+/g, ' ')
    if (!pupil || !message || busy) return
    const asked: PupilRecord = { ...pupil, chat: [...pupil.chat, { from: 'me', text: message }] }
    save(asked)
    setDraft('')
    setFailed(false)
    setBusy(true)
    character.current?.play(['turn.waiting'])
    try {
      const last = pupil.chat.findLast((m) => m.from === 'pupil')?.text.slice(0, 2000) ?? ''
      const reply = await post<TurnReply>('turn', {
        topic: pupil.topic,
        notebook: pupil.notebook,
        message,
        last,
        turn: pupil.turn + 1,
        temperament: pupil.temperament,
        pending: pupil.pending,
      })
      save({
        ...asked,
        notebook: reply.notebook,
        pending: reply.lines.find((l) => l.guess)?.guess ?? null,
        turn: reply.move === null || reply.move === 'chat' ? pupil.turn : pupil.turn + 1,
        chat: [...asked.chat, ...noted(reply), { from: 'pupil', text: spoken(reply.lines) }],
      })
      setFresh(reply.added)
      character.current?.play(reply.events)
    } catch {
      save(pupil)
      setDraft(message)
      setFailed(true)
      character.current?.play(['rest'])
    } finally {
      setBusy(false)
    }
  }

  function backFromExam({ sealed, score, failed: questions, doubts }: ExamOutcome) {
    if (!pupil) return
    save({ ...pupil, sealed, score, doubts: questions, chat: [...pupil.chat, ...doubts.map((text) => ({ from: 'pupil' as const, text }))] })
    setExamining(false)
  }

  const counts = sectionsOf(pupil)

  return (
    <main className={styles.room} data-pupil={pupil.color} data-welcome={welcome || undefined}>
      <header className={styles.top}>
        <Link className="round" href="/" aria-label="Voltar para a prateleira">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div className={styles.actions}>
          {search && (
            <button type="button" className="round" onClick={() => setSearching(true)} aria-label="Buscar fontes">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6" />
                <path d="M20 20l-4.5-4.5" />
              </svg>
            </button>
          )}
          <button type="button" className={styles.pill} onClick={() => setReading(true)}>
            Caderno <b>{counts.facts + counts.guesses}</b>
          </button>
          <button type="button" className="primary" onClick={() => setExamining(true)} disabled={busy}>
            Testar
          </button>
        </div>
      </header>

      <div className={styles.hero}>
        <Pupil ref={character} color={coverColor(pupil.color)} sections={counts} className={styles.view} />
        {welcome ? (
          <div className={styles.hello} aria-live="polite">
            {greeting(pupil).map((line, i) => (
              <p key={line} data-shown={shown > i || undefined}>
                {line}
              </p>
            ))}
          </div>
        ) : (
          <>
            <b>{pupil.name}</b>
            <span className="muted small" aria-live="polite">
              {busy ? `${pupil.name} está pensando…` : `Aprendendo ${pupil.topic}`}
            </span>
          </>
        )}
      </div>

      <div className={styles.log} ref={log} aria-live="polite" hidden={welcome && !failed}>
        <p className={styles.pupil}>{greeting(pupil).join(' ')}</p>
        {pupil.chat.map((m, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the chat only grows, so an index is a stable key
          <p key={i} className={styles[m.from]}>
            {m.text}
          </p>
        ))}
        {failed && (
          <p className={styles.failed} role="alert">
            {pupil.name} se distraiu e não ouviu. Manda de novo?
          </p>
        )}
      </div>

      <form className={styles.composer} onSubmit={send} data-hidden={!introduced || undefined} data-keyboard={keyboard || undefined}>
        <input
          ref={input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={500}
          autoComplete="off"
          placeholder={`Ensine algo para ${pupil.name}…`}
          aria-label="Sua mensagem"
        />
        <button type="submit" className={`round ${styles.send}`} disabled={busy || !draft.trim()} aria-label="Enviar">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </button>
      </form>
      <p className={`muted small ${styles.hint}`} data-hidden={!introduced || undefined}>
        Ele só aprende o que você explicar com as suas palavras.
      </p>

      {reading && <NotebookDrawer pupil={pupil} fresh={fresh} close={() => setReading(false)} />}
      {searching && <SourceSearch pupil={pupil} save={(sources) => save({ ...pupil, sources })} close={() => setSearching(false)} />}
      {examining && <ExamStage pupil={pupil} finish={backFromExam} cancel={() => setExamining(false)} />}
    </main>
  )
}
