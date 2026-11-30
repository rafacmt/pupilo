'use client'

import Link from 'next/link'
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { type AchievementId, wornBy } from '../../lib/achievements'
import { post, stream } from '../../lib/api'
import { type PupilEvent, stepEvent } from '../../lib/core/events'
import { toneOf } from '../../lib/core/examiners'
import { type Line, OWN_WORDS, spoken } from '../../lib/core/lines'
import type { Box } from '../../lib/core/look'
import type { Move } from '../../lib/core/moves'
import type { Fact } from '../../lib/core/notebook'
import { isReaction } from '../../lib/core/vocabulary'
import { dayBreaks } from '../../lib/day'
import { crop, type Stroke, WHAT_IS_THIS } from '../../lib/drawing'
import { withContext } from '../../lib/firstRun'
import { tap } from '../../lib/haptic'
import { asksOwnWords, marked, originOf } from '../../lib/origin'
import { reducedMotion } from '../../lib/preferences'
import { type ExamQuestion, type Message, type PupilRecord, QUESTIONS, sectionsOf, taughtAt } from '../../lib/pupils'
import { useBadges, usePreferences, usePupils } from '../../lib/storage'
import { withStep } from '../../lib/trail'
import { visitQuestion } from '../../lib/visit'
import { Earned } from '../badge/Earned'
import { useDialog } from '../dialog/useDialog'
import { DoubtCard } from '../exam/DoubtCard'
import { ExaminerLine } from '../exam/ExaminerLine'
import { QuestionCard, type Verdict } from '../exam/QuestionCard'
import { ResultCard } from '../exam/ResultCard'
import { StepTrail } from '../exam/StepTrail'
import { Icon } from '../icon/Icon'
import { BackArrow } from '../onboarding/PageShell'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { Drawing } from './Drawing'
import { Notebook } from './Notebook'
import styles from './Room.module.css'
import { SourceSearch } from './SourceSearch'
import { askOne, examAnswer, useExam } from './useExam'
import { useIdle } from './useIdle'
import { useVoice } from './useVoice'

type TurnReply = { notebook: Fact[]; added: number[]; move: Move | null; lines: Line[]; events: PupilEvent[]; look: Box | null }

const noted = (reply: TurnReply): Message[] =>
  reply.added.length
    ? [
        {
          from: 'noted',
          text: `Anotado no caderno · ${new Intl.ListFormat('pt-BR').format(reply.added.map((n) => `${reply.notebook.find((f) => f.n === n)?.from ? 'Palpite' : 'Fato'} ${n}`))}`,
        },
      ]
    : []

/** Which notebook columns a "noted" line names, so its book takes their colours. Older lines say "fato" and "palpite" in lower case. */
const notedKind = (text: string) => (/palpite/i.test(text) ? (/fato/i.test(text) ? 'both' : 'guesses') : 'facts')

/** The reply as chat lines: an opening reaction in its own bubble, then the rest. */
function replyMessages(lines: Line[]): Message[] {
  const split = lines.length > 1 && isReaction(lines[0])
  const parts = split ? [lines.slice(0, 1), lines.slice(1)] : [lines]
  return parts.map((part) => ({ from: 'pupil', text: spoken(part) }))
}

/** The rows a question card marks: the marked facts, or "Não sei", which is the last row. */
const markedRows = (q: Pick<ExamQuestion, 'alternatives' | 'marked'>) =>
  q.marked.length ? q.marked.map((n) => q.alternatives.findIndex((a) => a.fact === n)).filter((i) => i >= 0) : [q.alternatives.length]

const verdictOf = (q: ExamQuestion): Verdict => (q.ungraded ? 'none' : q.right ? 'right' : q.learned ? 'learned' : 'wrong')

/** When each part of the first-visit introduction shows, in ms: the three lines of the greeting, then the message field. */
const INTRO = [1300, 1900, 2500, 3100]
/** Every this many lesson turns in one visit, the pupil shows it is tired. */
const TIRED_EVERY = 30

const TAUGHT_ONLY = 'Seu pupilo só aprende o que você explicar com as suas palavras.'

const greeting = (p: PupilRecord) => [
  `Oi! Eu sou ${p.name}.`,
  `Quero virar especialista em ${p.topic}.`,
  p.notebook.length ? 'Tudo o que eu sei veio de você. Me ensina mais?' : 'Ainda não sei nada. Me ensina?',
]

/** The classroom: a conversation with one pupil, its notebook in a drawer, and the exam. */
export function Room({ id, search }: { id: string; search: boolean }) {
  const [pupils, update] = usePupils()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reading, setReading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [fresh, setFresh] = useState<number[]>([])
  /** The facts a "noted" line names, lit up in the notebook it opens. */
  const [showing, setShowing] = useState<number[]>([])
  const [shortcuts, setShortcuts] = useState(false)
  const [trail, setTrail] = useState<string[]>([])
  const [doubt, setDoubt] = useState<number | null>(null)
  const [folded, setFolded] = useState(false)
  const [explained, setExplained] = useState<number | undefined>(undefined)
  const [query, setQuery] = useState<string | undefined>(undefined)
  const [scrolled, setScrolled] = useState(false)
  const [compact, setCompact] = useState(false)
  const [away, setAway] = useState(false)
  const [docked, setDocked] = useState(0)
  const [pasted, setPasted] = useState(0)
  const [spokenDraft, setSpokenDraft] = useState(false)
  const [drawing, setDrawing] = useState<string | null>(null)
  const [drawingOpen, setDrawingOpen] = useState(false)
  const [sketch, setSketch] = useState<Stroke[]>([])
  const [{ drawing: canDraw }] = usePreferences()
  const [ownWords, setOwnWords] = useState<string | null>(null)
  const before = useRef('')
  const voice = useVoice((text) => {
    setDraft(before.current ? `${before.current} ${text}` : text)
    setSpokenDraft(true)
  })
  const character = useRef<PupilHandle>(null)
  useEffect(() => character.current?.talk(voice.speaking), [voice.speaking])
  const pressed = useRef<{ x: number; y: number } | null>(null)
  const lessonTurns = useRef(0)
  const badges = useBadges()
  const exam = useExam((next) => update((all) => all.map((p) => (p.id === next.id ? next : p))), character, badges)
  // The badges the user had when the room opened, so that one earned during the conversation is announced once.
  const had = useRef<AchievementId[] | null>(null)
  const [won, setWon] = useState<AchievementId[]>([])
  useEffect(() => {
    if (!pupils) return
    const before = had.current
    had.current = badges
    const now = before ? badges.filter((b) => !before.includes(b)) : []
    if (now.length) setWon(now)
  }, [pupils, badges])
  const log = useRef<HTMLDivElement>(null)
  const dock = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  /** The message to show once the notebook closes, chosen from one of its facts. */
  const jump = useRef<number | null>(null)
  const room = useRef<HTMLElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const [shown, setShown] = useState(0)
  /** Whether the conversation has already left its empty state, so a failed first message does not play the greeting again. */
  const left = useRef(false)
  const pupil = pupils?.find((p) => p.id === id)
  const hasPupil = Boolean(pupil)
  const welcome = pupil?.chat.length === 0
  const unsent = pupil?.unsent

  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the room opens, so what the user types after is kept
  useEffect(() => {
    if (!unsent) return
    setDraft(unsent.text)
    setPasted(unsent.pasted)
    setSpokenDraft(unsent.spoken)
  }, [hasPupil])
  const introduced = shown === INTRO.length
  const save = (next: PupilRecord) => update((all) => all.map((p) => (p.id === next.id ? next : p)))
  /** Saves the first message of a conversation, moving the greeting up from the empty state to the top of the log. */
  const leave = (next: PupilRecord) => {
    const main = room.current
    if (!welcome || !main || !document.startViewTransition || reducedMotion()) return save(next)
    main.dataset.leaving = ''
    document.startViewTransition(() => flushSync(() => save(next))).finished.finally(() => delete main.dataset.leaving)
  }
  const messages = pupil?.chat.length
  const offering = Boolean(search && pupil?.known === 'starting' && !pupil.offered && !pupil.sources?.length)

  useEffect(() => {
    if (!hasPupil) return
    if (!welcome) left.current = true
    if (!welcome || left.current || reducedMotion()) return setShown(INTRO.length)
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
  }, [hasPupil, welcome])

  useEffect(() => {
    if (introduced && welcome) input.current?.focus()
  }, [introduced, welcome])

  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls to the newest message whenever one is added, the pupil starts thinking, or the field or the source offer below the conversation appears
  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight)
  }, [messages, busy, offering, introduced])

  // The log keeps room under it for the bar at the bottom, and stays on the newest message while either changes size.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the bar and the log are drawn only once the pupil has loaded
  useEffect(() => {
    const bar = dock.current
    const list = log.current
    if (!bar || !list) return
    const observer = new ResizeObserver(() => {
      setDocked(bar.offsetHeight)
      if (pinned.current) list.scrollTo(0, list.scrollHeight)
    })
    observer.observe(bar)
    observer.observe(list)
    return () => observer.disconnect()
  }, [hasPupil])

  const firstDoubt = pupil?.failed?.findIndex((q) => !q.learned) ?? -1
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the room opens, so a skipped doubt stays closed
  useEffect(() => {
    if (hasPupil && firstDoubt >= 0) setDoubt(firstDoubt)
  }, [hasPupil])

  const misses = pupil?.failed ?? []
  const open = doubt !== null && !exam.running ? misses[doubt] : undefined
  const findSource = (question: string) => {
    setQuery(question)
    setSearching(true)
  }
  const doubtActions = open
    ? [...(search ? [{ label: 'Procurar uma Fonte', onSelect: () => findSource(open.question) }] : []), { label: 'Pular', onSelect: () => next() }]
    : []
  const next = () => {
    setExplained(undefined)
    setDoubt(doubt !== null && doubt + 1 < misses.length ? doubt + 1 : null)
  }

  useEffect(() => {
    const byNumber = (e: globalThis.KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === '?' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        return setShortcuts(true)
      }
      if (folded) return
      doubtActions[Number(e.key) - 1]?.onSelect()
    }
    addEventListener('keydown', byNumber)
    return () => removeEventListener('keydown', byNumber)
  })

  useIdle(character, !pupil || busy || exam.running || failed)

  if (!pupils)
    return (
      <main className={styles.room} aria-busy="true">
        <header className={styles.top}>
          <span className={`skeleton ${styles.skRound}`} />
          <div className={styles.actions}>
            <span className={`skeleton ${styles.skRound}`} />
            <span className={`skeleton ${styles.skPill}`} />
            <span className={`skeleton ${styles.skPill}`} />
          </div>
        </header>
        <div className={styles.hero}>
          <span className={`skeleton ${styles.skView}`} />
        </div>
        <div className={styles.log}>
          <span className={`skeleton ${styles.skLine}`} />
          <span className={`skeleton ${styles.skLine}`} />
        </div>
        <span className={`skeleton ${styles.skComposer}`} />
      </main>
    )
  if (!pupil)
    return (
      <main className="empty">
        <span className="empty-mark">
          <Icon name="book_2" />
        </span>
        <h1>Pupilo Não Encontrado</h1>
        <p className="muted">Esse pupilo não está salvo neste navegador.</p>
        <Link className="primary" href="/">
          Ver Prateleira
        </Link>
      </main>
    )

  async function send(event: { preventDefault: () => void }) {
    event.preventDefault()
    const message = draft.trim().replace(/\s+/g, ' ')
    if (!pupil || !message || busy) return
    tap()
    const pastedPart = Math.min(pasted, message.length)
    const how = originOf(pastedPart, spokenDraft)
    const asked: PupilRecord = {
      ...pupil,
      unsent: undefined,
      chat: [...pupil.chat, { from: 'me', text: message, at: Date.now(), ...(drawing && { drawing }) }],
      ...(pupil.known === 'starting' && { offered: true }),
    }
    setDraft('')
    setPasted(0)
    setSpokenDraft(false)
    setDrawing(null)
    setSketch([])
    if (asksOwnWords(message, pastedPart, ownWords)) {
      setOwnWords(message)
      leave({ ...asked, chat: [...asked.chat, { from: 'pupil', text: OWN_WORDS }] })
      voice.speak(OWN_WORDS)
      return
    }
    leave(asked)
    setFailed(false)
    setBusy(true)
    character.current?.play(['turn.waiting'])
    setTrail([])
    let steps: string[] = []
    let shownNote = false
    try {
      const last =
        pupil.chat
          .flatMap((m) => (m.from === 'pupil' ? [m.text] : []))
          .at(-1)
          ?.slice(0, 2000) ?? ''
      const body = {
        topic: pupil.topic,
        notebook: pupil.notebook,
        message,
        last,
        turn: pupil.turn + 1,
        temperament: pupil.temperament,
        pending: pupil.pending,
        doubts: pupil.doubts,
        ...(drawing && { drawing }),
      }
      const reply = await stream<TurnReply>('turn', body, (step) => {
        steps = withStep(steps, step)
        setTrail(steps)
        const event = stepEvent(step)
        if (event) character.current?.play([event])
        if (step.kind === 'noted' && step.added.length && !step.conflict) {
          shownNote = true
          save({ ...asked, notebook: marked(pupil.notebook, step.notebook, step.added, how) })
          setFresh(step.added)
          character.current?.play(['fact.added', 'turn.waiting'])
        }
      })
      const taughtFact = reply.added.some((n) => !reply.notebook.find((f) => f.n === n)?.from)
      const asking = drawing && reply.look ? await crop(drawing, reply.look).catch(() => null) : null
      const replied: PupilRecord = {
        ...asked,
        notebook: marked(pupil.notebook, reply.notebook, reply.added, how),
        pending: reply.lines.find((l) => l.guess)?.guess ?? null,
        turn: reply.move === null || reply.move === 'chat' ? pupil.turn : pupil.turn + 1,
        corrected: (pupil.corrected ?? 0) + reply.added.filter((n) => pupil.notebook.some((f) => f.n === n && !f.from)).length,
        taughtTurns: (pupil.taughtTurns ?? 0) + (taughtFact ? 1 : 0),
        chat: [
          ...asked.chat,
          ...noted(reply),
          ...replyMessages(reply.lines),
          ...(asking ? [{ from: 'pupil' as const, text: WHAT_IS_THIS, drawing: asking }] : []),
        ],
      }
      save(replied)
      voice.speak(asking ? `${spoken(reply.lines)} ${WHAT_IS_THIS}` : spoken(reply.lines))
      setFresh(reply.added)
      if (open && reply.added.length) setExplained(reply.added[0])
      lessonTurns.current++
      const events = reply.events.filter((e) => !(shownNote && e === 'fact.added'))
      character.current?.play(lessonTurns.current % TIRED_EVERY ? events : [...events, 'pupil.tired'])
      const visiting = taughtFact && !open && introduced ? visitQuestion(replied, replied.taughtTurns ?? 0) : null
      if (visiting !== null) await visit(replied, visiting)
    } catch {
      save(pupil)
      setDraft(message)
      setDrawing(drawing)
      setSketch(sketch)
      setPasted(pastedPart)
      setSpokenDraft(how === 'spoken')
      setFailed(true)
      character.current?.play(['request.failed', 'rest'])
    } finally {
      setBusy(false)
    }
  }

  /**
   * An examiner visiting the lesson asks one question of the last exam that is still open. The card has no grade
   * and changes no score. When the pupil has nothing in the notebook for it, the doubt card opens at once.
   */
  async function visit(record: PupilRecord, index: number) {
    if (!record.sealed) return
    setTrail([])
    let steps: string[] = []
    try {
      const graded = await askOne(record.sealed, record, index, (step) => {
        steps = withStep(steps, step)
        setTrail(steps)
      })
      save({
        ...record,
        visited: [...(record.visited ?? []), index],
        chat: [
          ...record.chat,
          { from: 'system', text: `Visita · ${graded.examiner} passou para perguntar. Sem nota.`, at: Date.now() },
          { from: 'question', question: { ...graded, index, answer: examAnswer(graded.answer), ungraded: true } },
        ],
      })
      if (!graded.marked.length) {
        character.current?.play(['question.unknown'])
        setFolded(false)
        setDoubt((record.failed ?? []).findIndex((q) => q.index === index))
      }
    } catch {}
  }

  async function testPupil(next = pupil) {
    if (!next) return
    setDoubt(null)
    if (await exam.run(next)) {
      setFolded(false)
      setDoubt(0)
    }
  }

  /** Asks a doubt's question again after the user explained it. The exam's score does not change. */
  async function retry() {
    if (!pupil?.sealed || !open || doubt === null) return
    setBusy(true)
    character.current?.play(['turn.waiting'])
    try {
      const graded = await askOne(pupil.sealed, pupil, open.index, () => {})
      const learned = graded.right
      const mark = (q: ExamQuestion) => (q.index === open.index ? { ...q, learned } : q)
      save({
        ...pupil,
        failed: pupil.failed?.map(mark),
        doubts: learned ? pupil.doubts.filter((q) => q !== open.question) : pupil.doubts,
        chat: [
          ...pupil.chat.map((m) => (m.from === 'question' ? { ...m, question: mark(m.question) } : m)),
          { from: 'system', text: `Dúvida anterior · ${open.examiner} perguntou de novo`, at: Date.now() },
          { from: 'question', question: { ...graded, index: open.index, answer: examAnswer(graded.answer), right: false, learned } },
          { from: 'pupil', text: learned ? 'Agora eu soube responder. Obrigado por me ensinar!' : 'Ainda não sei responder isso. Me explica de outro jeito?' },
        ],
      })
      character.current?.play([learned ? 'exam.answer.right' : 'exam.answer.wrong'])
      if (learned) next()
      else setExplained(undefined)
    } catch {
      setFailed(true)
      character.current?.play(['request.failed', 'rest'])
    } finally {
      setBusy(false)
    }
  }

  const counts = sectionsOf(pupil)
  const days = dayBreaks(pupil.chat)
  const sendOnEnter = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    e.currentTarget.form?.requestSubmit()
  }

  return (
    <main
      ref={room}
      className={styles.room}
      data-pupil={pupil.color}
      data-welcome={welcome || undefined}
      data-offer={offering || undefined}
      data-exam={exam.running || undefined}
      data-doubt={open ? true : undefined}
      data-compact={compact || undefined}
    >
      <header className={styles.top}>
        <Link className="round" href="/" aria-label="Voltar para a prateleira" data-tip="Voltar" data-tip-place="below start">
          <BackArrow />
        </Link>
        <div className={styles.actions}>
          <button type="button" className={`tint ${styles.pill}`} onClick={() => setReading(true)}>
            <span>Caderno</span> <b>{counts.facts + counts.guesses}</b>
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => {
              tap()
              testPupil()
            }}
            disabled={busy || exam.running}
          >
            Testar
          </button>
        </div>
      </header>

      {/* A tap on the pupil opens its notebook; a drag still turns it. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the name beside it is the button for keyboards and screen readers */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the name beside it is the button for keyboards and screen readers */}
      <div
        className={styles.hero}
        onPointerDown={(e) => {
          pressed.current = { x: e.clientX, y: e.clientY }
        }}
        onClick={(e) => {
          const from = pressed.current
          if (!from || !(e.target instanceof HTMLCanvasElement)) return
          if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) setReading(true)
        }}
      >
        <Pupil ref={character} color={coverColor(pupil.color)} sections={counts} accessories={wornBy(pupil, badges)} className={styles.view} />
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
            <div className={styles.name}>
              <button type="button" className={styles.who} onClick={() => setReading(true)} aria-haspopup="dialog" data-tip="Abrir Caderno">
                <b>{pupil.name}</b>
              </button>
              {voice.canSpeak && voice.on && (
                <button
                  type="button"
                  className={`tint ${styles.mute}`}
                  onClick={voice.toggleMute}
                  aria-pressed={!voice.muted}
                  aria-label={voice.muted ? 'Ligar Voz' : 'Desligar Voz'}
                  data-tip={voice.muted ? 'Ligar Voz' : 'Desligar Voz'}
                >
                  <Icon name={voice.muted ? 'volume_off' : 'volume_up'} />
                </button>
              )}
            </div>
            <span className={`muted small ${styles.topic}`}>
              <button type="button" className={styles.who} onClick={() => setReading(true)} aria-haspopup="dialog" data-tip="Abrir Caderno">
                Aprendendo {pupil.topic}
              </button>
              <button type="button" className={`tint ${styles.info}`} aria-label={TAUGHT_ONLY} data-tip={TAUGHT_ONLY} data-tip-place="end">
                <Icon name="info" />
              </button>
            </span>
          </>
        )}
      </div>

      <div className={styles.stage}>
        <div
          className={styles.log}
          ref={log}
          aria-live="polite"
          hidden={welcome && !failed}
          data-scrolled={scrolled || undefined}
          style={{ '--dock': `${docked}px` } as CSSProperties}
          onScroll={(e) => {
            const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
            setScrolled(scrollTop > 0)
            // Compact once the conversation scrolls, expanded again at its top. A top reached only because the
            // taller compact log fits everything is not the user's scroll, so it stays compact instead of flickering.
            if (scrollTop > 0) setCompact(true)
            else if (scrollHeight > clientHeight) setCompact(false)
            const below = scrollHeight - scrollTop - clientHeight
            pinned.current = below < 2
            setAway(below > clientHeight / 2)
          }}
        >
          {!welcome && <p className={`${styles.pupil} ${styles.greeting}`}>{greeting(pupil).join(' ')}</p>}
          {pupil.chat.flatMap((m, i) => [
            days.has(i) && (
              // biome-ignore lint/suspicious/noArrayIndexKey: the chat only grows, so an index is a stable key
              <p key={`day-${i}`} className={styles.day}>
                {days.get(i)}
              </p>
            ),
            m.from === 'question' ? (
              <QuestionCard
                // biome-ignore lint/suspicious/noArrayIndexKey: the chat only grows, so an index is a stable key
                key={i}
                step={m.question.index + 1}
                total={QUESTIONS}
                examiner={m.question.examiner}
                tone={toneOf(m.question.examiner)}
                question={m.question.question}
                alternatives={m.question.alternatives}
                marked={markedRows(m.question)}
                answer={m.question.answer}
                verdict={verdictOf(m.question)}
              />
            ) : m.from === 'result' ? (
              <ResultCard
                // biome-ignore lint/suspicious/noArrayIndexKey: the chat only grows, so an index is a stable key
                key={i}
                pupilName={pupil.name}
                results={m.results}
                known={m.known}
                rejected={m.rejected}
                unknown={m.unknown}
                onFindSource={findSource}
              />
            ) : m.from === 'noted' ? (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: the chat only grows, so an index is a stable key
                key={i}
                id={`message-${i}`}
                type="button"
                className={`tint ${styles.noted}`}
                data-kind={notedKind(m.text)}
                aria-haspopup="dialog"
                onClick={() => {
                  setShowing((m.text.match(/\d+/g) ?? []).map(Number))
                  setReading(true)
                }}
              >
                {m.text}
              </button>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: the chat only grows, so an index is a stable key
              <div key={i} id={`message-${i}`} className={styles[m.from]}>
                {/* biome-ignore lint/performance/noImgElement: a data URL drawn in the browser, not an asset next/image could optimise */}
                {m.drawing && <img className={styles.drawing} src={m.drawing} alt={m.from === 'me' ? 'Seu desenho' : 'Parte do seu desenho'} />}
                <p>{m.text}</p>
              </div>
            ),
          ])}
          {exam.live &&
            (exam.live.graded ? (
              <QuestionCard
                step={exam.live.step}
                total={QUESTIONS}
                examiner={exam.live.graded.examiner}
                tone={toneOf(exam.live.graded.examiner)}
                question={exam.live.graded.question}
                alternatives={exam.live.graded.alternatives}
                scanning={exam.live.scanning}
              />
            ) : (
              <div className={styles.asking} role="status">
                {exam.live.question && (
                  <ExaminerLine examiner={exam.live.examiner} tone={toneOf(exam.live.examiner)}>
                    {exam.live.question}
                  </ExaminerLine>
                )}
                <StepTrail
                  steps={[
                    ...exam.live.trail.map((label) => ({ label, state: 'done' as const })),
                    { label: exam.live.question ? 'Procurando no caderno' : 'Lendo a pergunta', state: 'active' },
                  ]}
                />
              </div>
            ))}
          {busy && (
            <div className={styles.pupil} role="status">
              <StepTrail
                steps={[
                  ...trail.map((label) => ({ label, state: 'done' as const })),
                  { label: trail.length ? 'Pensando no que dizer' : 'Lendo o que você escreveu', state: 'active' },
                ]}
              />
            </div>
          )}
          {failed && (
            <div className="notice appear" role="alert">
              <p>{pupil.name} se distraiu e não ouviu.</p>
              <button type="button" className="danger" onClick={(e) => (draft.trim() ? send(e) : retry())}>
                Tentar de Novo
              </button>
            </div>
          )}
        </div>

        <div className={styles.dock} ref={dock}>
          {away && (
            <button
              type="button"
              className={`round ${styles.down}`}
              onClick={() => log.current?.scrollTo({ top: log.current.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' })}
              aria-label="Ir para o Fim"
              data-tip="Ir para o Fim"
            >
              <Icon name="keyboard_arrow_down" />
            </button>
          )}
          {open && doubt !== null && (
            <div className={`appear ${styles.stack}`}>
              <DoubtCard
                step={doubt + 1}
                total={misses.length}
                examiner={open.examiner}
                tone={toneOf(open.examiner)}
                question={open.question}
                answer={open.marked.length ? open.answer : undefined}
                actions={doubtActions}
                noted={explained}
                onRetry={busy ? undefined : retry}
                collapsed={folded}
                onToggle={() => setFolded(!folded)}
                onClose={() => setDoubt(null)}
              />
            </div>
          )}
          {offering && !open && !exam.running && (
            <section className={styles.invite} aria-label="Fontes">
              <div>
                <p>Quer ler uma fonte sobre {pupil.topic} antes de continuar?</p>
                <p className="muted small">Você lê e depois explica com as suas palavras.</p>
              </div>
              <div className={styles.actions}>
                <button type="button" className="quiet" onClick={() => save({ ...pupil, offered: true })}>
                  Agora Não
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    save({ ...pupil, offered: true })
                    findSource(pupil.topic)
                  }}
                >
                  Procurar
                </button>
              </div>
            </section>
          )}
          {!open && pupil.invited && !exam.running && (
            <section className={`appear ${styles.invite}`} aria-label="Nova Rodada">
              <div>
                <p>Os especialistas têm perguntas novas para {pupil.name}.</p>
                <p className="muted small">São 6 perguntas diferentes sobre o mesmo assunto.</p>
              </div>
              <div className={styles.actions}>
                <button type="button" className="quiet" onClick={() => save({ ...pupil, invited: false })}>
                  Agora Não
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    testPupil({
                      ...pupil,
                      invited: false,
                      sealed: null,
                      previous: [...(pupil.previous ?? []), ...(pupil.sealed ? [pupil.sealed] : [])],
                      visited: [],
                      round: (pupil.round ?? 1) + 1,
                    })
                  }
                >
                  Nova Rodada
                </button>
              </div>
            </section>
          )}
          {exam.verdict && (
            <div className={styles.verdict} data-right={exam.verdict.right || undefined} role="status">
              <b>{exam.verdict.right ? 'Certo' : 'Errado'}</b>
              {/* biome-ignore lint/a11y/noAutofocus: the verdict's only action takes focus, so Enter moves the exam on */}
              <button type="button" className="primary" onClick={exam.advance} autoFocus>
                {exam.verdict.last ? 'Ver Nota' : 'Continuar'}
              </button>
            </div>
          )}
          {exam.running && (
            <p className={`muted small appear ${styles.status}`} role="status">
              {pupil.name} está fazendo a prova. Você volta a ensinar no fim.
            </p>
          )}
          {introduced && unsent && draft === unsent.text && (
            <p className={`muted small ${styles.status}`} role="status">
              Este texto ainda não foi anotado.
            </p>
          )}
          {voice.stopped && (
            <p className={`muted small ${styles.status}`} role="status">
              {voice.stopped}
            </p>
          )}
          <form className={styles.composer} onSubmit={send} data-hidden={!introduced || undefined}>
            {drawing && (
              <div className={styles.attached}>
                {/* biome-ignore lint/performance/noImgElement: a data URL drawn in the browser, not an asset next/image could optimise */}
                <img src={drawing} alt="Desenho anexado" />
                <button type="button" aria-label="Tirar o desenho" data-tip="Tirar" onClick={() => setDrawing(null)}>
                  <Icon name="close" />
                </button>
              </div>
            )}
            <textarea
              ref={input}
              rows={1}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                if (!e.target.value) {
                  setPasted(0)
                  setSpokenDraft(false)
                }
              }}
              onKeyDown={sendOnEnter}
              onPaste={(e) => setPasted(pasted + e.clipboardData.getData('text').length)}
              maxLength={500}
              autoComplete="off"
              placeholder={
                exam.running
                  ? 'Prova em andamento'
                  : voice.listening
                    ? voice.hearing
                      ? 'Ouvindo…'
                      : 'Ligando o microfone…'
                    : drawing
                      ? `Explique o desenho para ${pupil.name}…`
                      : open
                        ? `Explique para ${pupil.name}…`
                        : `Ensine algo para ${pupil.name}…`
              }
              disabled={exam.running}
              aria-label={exam.running ? 'Campo de mensagem desativado durante a prova' : 'Sua mensagem'}
            />
            {canDraw && (
              <button
                type="button"
                className={`round ${styles.draw}`}
                disabled={busy || exam.running || voice.listening}
                onClick={() => setDrawingOpen(true)}
                aria-label={drawing ? 'Trocar o desenho' : 'Desenhar'}
                data-tip={drawing ? 'Trocar o desenho' : 'Desenhar'}
              >
                <Icon name="stylus_note" />
              </button>
            )}
            {voice.canListen && (voice.listening || !draft.trim()) ? (
              <button
                type="button"
                className={`round ${styles.send}`}
                data-listening={voice.hearing || undefined}
                disabled={busy || exam.running}
                onClick={() => {
                  if (!voice.listening) before.current = draft.trim()
                  voice.listen()
                }}
                aria-pressed={voice.listening}
                aria-label={voice.listening ? 'Parar de ouvir' : 'Falar'}
                data-tip={voice.listening ? 'Parar' : 'Falar'}
              >
                <Icon name={voice.listening ? 'stop' : 'mic'} />
              </button>
            ) : (
              <button type="submit" className={`round ${styles.send}`} disabled={busy || exam.running || !draft.trim()} aria-label="Enviar" data-tip="Enviar">
                <Icon name="arrow_upward" />
              </button>
            )}
          </form>
        </div>
      </div>

      {reading && (
        <Notebook
          pupil={pupil}
          fresh={fresh}
          showing={showing}
          close={() => {
            setReading(false)
            setShowing([])
            const message = jump.current === null ? null : document.getElementById(`message-${jump.current}`)
            jump.current = null
            if (!message) return
            message.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
            message.removeAttribute('data-shown')
            void message.offsetWidth
            message.setAttribute('data-shown', '')
          }}
          rewriteContext={async (text) => {
            try {
              const { notebook } = await post<{ notebook: Fact[] }>('notes', { topic: pupil.topic, text })
              if (!notebook.length) return false
              const next = withContext(pupil, text, notebook)
              save(next)
              setFresh(next.context?.facts ?? [])
              return true
            } catch {
              return false
            }
          }}
          seeLesson={(n) => {
            const at = taughtAt(pupil.chat, n)
            if (at >= 0)
              return () => {
                jump.current = at
              }
          }}
          voice={voice.canSpeak && voice.on ? { muted: voice.muted, toggle: voice.toggleMute } : undefined}
          findSource={search ? () => findSource(pupil.topic) : undefined}
          openDoubt={(question) => {
            const at = misses.findIndex((q) => q.question === question)
            if (at >= 0) {
              setFolded(false)
              setDoubt(at)
            }
            setReading(false)
          }}
        />
      )}
      {shortcuts && <Shortcuts close={() => setShortcuts(false)} />}
      {won.length > 0 && <Earned fresh={won} pupil={pupil} badges={badges} wear={(wearing) => save({ ...pupil, wearing })} close={() => setWon([])} />}
      {drawingOpen && <Drawing attach={setDrawing} close={() => setDrawingOpen(false)} kept={sketch} keep={setSketch} />}
      {searching && <SourceSearch pupil={pupil} query={query} save={(sources) => save({ ...pupil, sources })} close={() => setSearching(false)} />}
    </main>
  )
}

/** The keys the room answers to. Opens with `?` when no text field has focus. */
function Shortcuts({ close }: { close: () => void }) {
  const { dismiss, props } = useDialog(close)
  return (
    <dialog {...props} className={styles.shortcuts} aria-labelledby="shortcuts-title">
      <div className={styles.sheet}>
        <header>
          <h2 id="shortcuts-title">Atalhos</h2>
          <button type="button" className="close" aria-label="Fechar" onClick={dismiss}>
            <Icon name="close" />
          </button>
        </header>
        <dl>
          <dt>
            <kbd>1</kbd> <kbd>2</kbd>
          </dt>
          <dd>Ações da Dúvida</dd>
          <dt>
            <kbd>Enter</kbd>
          </dt>
          <dd>Enviar</dd>
          <dt>
            <kbd>Shift</kbd> <kbd>Enter</kbd>
          </dt>
          <dd>Nova Linha</dd>
          <dt>
            <kbd>Esc</kbd>
          </dt>
          <dd>Fechar Janela</dd>
        </dl>
      </div>
    </dialog>
  )
}
