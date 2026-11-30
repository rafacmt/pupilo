'use client'

import Link from 'next/link'
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { newlyEarned, type Progress, progressOf, sealsOf, titleOf } from '../../lib/achievements'
import { stream } from '../../lib/api'
import type { PupilEvent } from '../../lib/core/events'
import { toneOf } from '../../lib/core/examiners'
import { DONT_KNOW, type Line, OWN_WORDS, spoken } from '../../lib/core/lines'
import type { Move } from '../../lib/core/moves'
import { type Fact, taught } from '../../lib/core/notebook'
import { isReaction } from '../../lib/core/vocabulary'
import { returningDoubts, returningLine, usedFacts } from '../../lib/doubts'
import { LEVELS, levelOf, MISSIONS, type Mission, missionOf } from '../../lib/levels'
import { asksOwnWords, copiesSource, marked, originOf } from '../../lib/origin'
import { reducedMotion } from '../../lib/preferences'
import { type ExamQuestion, headOnlyOf, localDay, type Message, type PupilRecord, sectionsOf, withDay } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { withStep } from '../../lib/trail'
import { visitQuestion } from '../../lib/visit'
import { AchievementMoment } from '../achievements/AchievementMoment'
import { LevelMark } from '../achievements/LevelMark'
import { MissionCard } from '../achievements/MissionCard'
import type { Tier } from '../achievements/seal'
import { DoubtCard } from '../exam/DoubtCard'
import { ExaminerLine } from '../exam/ExaminerLine'
import { QuestionCard, type Verdict } from '../exam/QuestionCard'
import { ResultCard } from '../exam/ResultCard'
import { StepTrail } from '../exam/StepTrail'
import { SettingsCard } from '../onboarding/SettingsCard'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { Notebook } from './Notebook'
import styles from './Room.module.css'
import { SourceSearch } from './SourceSearch'
import { TeachWays } from './TeachWays'
import { askOne, examAnswer, isReview, QUESTIONS, useExam } from './useExam'
import { useVoice } from './useVoice'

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

/** The reply as chat lines: an opening reaction in its own bubble, then the rest. The first carries the steps. */
function replyMessages(lines: Line[], steps: string[], seconds: number): Message[] {
  const split = lines.length > 1 && isReaction(lines[0])
  const parts = split ? [lines.slice(0, 1), lines.slice(1)] : [lines]
  return parts.map((part, i) => ({ from: 'pupil', text: spoken(part), ...(i === 0 ? { steps, seconds } : {}) }))
}

/** The rows a question card marks: the marked facts, or "Não sei", which is the last row. */
const markedRows = (q: Pick<ExamQuestion, 'alternatives' | 'marked'>) =>
  q.marked.length ? q.marked.map((n) => q.alternatives.findIndex((a) => a.fact === n)).filter((i) => i >= 0) : [q.alternatives.length]

const verdictOf = (q: ExamQuestion): Verdict => (q.ungraded ? 'none' : q.right ? 'right' : q.learned ? 'learned' : 'wrong')

/** When each part of the first-visit introduction shows, in ms: the three lines of the greeting, then the message field. */
const INTRO = [1300, 1900, 2500, 3100]

const greeting = (p: PupilRecord) => [
  `Oi! Eu sou ${p.name}.`,
  `Quero virar especialista em ${p.topic}.`,
  p.notebook.some((f) => f.prior)
    ? 'Já sei um pouco, mas falta muito. Me ensina?'
    : p.notebook.length
      ? 'Tudo o que eu sei veio de você. Me ensina mais?'
      : 'Ainda não sei nada. Me ensina?',
]

/** The classroom: a conversation with one pupil, its notebook in a drawer, and the exam. */
export function Room({ id, search }: { id: string; search: boolean }) {
  const [pupils, update] = usePupils()
  const [preferences, setPreferences] = usePreferences()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<'turn' | 'retry' | null>(null)
  const [reading, setReading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [fresh, setFresh] = useState<number[]>([])
  const [keyboard, setKeyboard] = useState(false)
  const [trail, setTrail] = useState<string[]>([])
  const [opened, setOpened] = useState<number | null>(null)
  const [doubt, setDoubt] = useState<number | null>(null)
  const [folded, setFolded] = useState(false)
  const [explained, setExplained] = useState<number | undefined>(undefined)
  const [query, setQuery] = useState<string | undefined>(undefined)
  const [scrolled, setScrolled] = useState(false)
  const [pasted, setPasted] = useState(0)
  const [spokenDraft, setSpokenDraft] = useState(false)
  const [ownWords, setOwnWords] = useState<string | null>(null)
  const [choosing, setChoosing] = useState(false)
  const [writing, setWriting] = useState(false)
  const [starting, setStarting] = useState<PupilRecord | null>(null)
  const before = useRef('')
  const voice = useVoice((text) => {
    setDraft(before.current ? `${before.current} ${text}` : text)
    setSpokenDraft(true)
  })
  const character = useRef<PupilHandle>(null)
  const exam = useExam((next) => update((all) => all.map((p) => (p.id === next.id ? next : p))), character)
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [shown, setShown] = useState(0)
  const pupil = pupils?.find((p) => p.id === id)
  const hasPupil = Boolean(pupil)
  const welcome = pupil?.chat.length === 0
  const introduced = shown === INTRO.length
  const save = (next: PupilRecord) => update((all) => all.map((p) => (p.id === next.id ? next : p)))
  const messages = pupil?.chat.length
  const offering = Boolean(search && pupil?.known === 'starting' && !pupil.offered && !pupil.sources?.length)

  useEffect(() => {
    if (!hasPupil) return
    if (!welcome || reducedMotion()) return setShown(INTRO.length)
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls to the newest message whenever one is added, the pupil starts thinking, or the field or the source offer below the conversation appears
  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight)
  }, [messages, busy, offering, introduced])

  const pinned = useRef(true)
  // A card under the conversation, or a line that settles its height, changes the sizes after the scroll above ran,
  // so while the user has not scrolled up, keep the newest line in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: observes the lines again whenever one is added
  useEffect(() => {
    const box = log.current
    if (!box) return
    const keep = new ResizeObserver(() => pinned.current && box.scrollTo(0, box.scrollHeight))
    keep.observe(box)
    for (const line of box.children) keep.observe(line)
    return () => keep.disconnect()
  }, [hasPupil, messages])

  // An achievement is shown once, after the pupil's reply has finished and never during an exam.
  const seen = useRef<Progress[] | null>(null)
  const [moment, setMoment] = useState<Progress[]>([])
  const settled = !busy && !exam.running && !exam.verdict
  useEffect(() => {
    if (!pupils) return
    const now = progressOf(pupils)
    if (!seen.current) seen.current = now
    if (!settled) return
    const fresh = newlyEarned(seen.current, now)
    seen.current = now
    if (fresh.length) setMoment(fresh)
  }, [pupils, settled])
  const nextMoment = useCallback(() => setMoment((shown) => shown.slice(1)), [])

  const firstDoubt = pupil?.failed?.findIndex((q) => !q.learned) ?? -1
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the room opens, so a skipped doubt stays closed
  useEffect(() => {
    if (hasPupil && firstDoubt >= 0) setDoubt(firstDoubt)
  }, [hasPupil])

  const misses = pupil?.failed ?? []
  const back = pupil ? returningDoubts(pupil) : null
  const open = doubt !== null && !exam.running ? misses[doubt] : undefined
  const findSource = (question: string) => {
    setQuery(question)
    setSearching(true)
  }
  const doubtActions = open
    ? [
        { label: 'Explicar com minhas palavras', onSelect: () => input.current?.focus() },
        ...(search ? [{ label: 'Procurar uma fonte', onSelect: () => findSource(open.question) }] : []),
        { label: 'Pular', onSelect: () => next() },
      ]
    : []
  const next = () => {
    setExplained(undefined)
    setDoubt(doubt !== null && doubt + 1 < misses.length ? doubt + 1 : null)
  }

  useEffect(() => {
    const byNumber = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || folded) return
      doubtActions[Number(e.key) - 1]?.onSelect()
    }
    addEventListener('keydown', byNumber)
    return () => removeEventListener('keydown', byNumber)
  })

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
    const pastedPart = Math.min(pasted, message.length)
    const how = originOf(pastedPart, spokenDraft)
    const asked: PupilRecord = { ...pupil, chat: [...pupil.chat, { from: 'me', text: message }], ...(pupil.known === 'starting' && { offered: true }) }
    setDraft('')
    setPasted(0)
    setSpokenDraft(false)
    if (asksOwnWords(message, pastedPart, ownWords) || copiesSource(message, pupil.sources ?? [], ownWords)) {
      setOwnWords(message)
      save({ ...asked, chat: [...asked.chat, { from: 'pupil', text: OWN_WORDS }] })
      voice.speak(OWN_WORDS)
      return
    }
    setMoment([])
    const reexplained = ownWords !== null && message !== ownWords && how !== 'pasted'
    setOwnWords(null)
    save(asked)
    setFailed(null)
    setBusy(true)
    character.current?.play(['turn.waiting'])
    setTrail([])
    const started = Date.now()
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
        doubt: Boolean(open),
      }
      const reply = await stream<TurnReply>('turn', body, (step) => {
        steps = withStep(steps, step)
        setTrail(steps)
        if (step.kind === 'noted' && step.added.length) {
          shownNote = true
          save({ ...asked, notebook: marked(pupil.notebook, step.notebook, step.added, how) })
          setFresh(step.added)
          character.current?.play(['fact.added', 'turn.waiting'])
        }
      })
      const taughtFact = reply.added.some((n) => !reply.notebook.find((f) => f.n === n)?.from)
      const replied: PupilRecord = {
        ...asked,
        notebook: marked(pupil.notebook, reply.notebook, reply.added, how),
        pending: reply.lines.find((l) => l.guess)?.guess ?? null,
        turn: reply.move === null || reply.move === 'chat' ? pupil.turn : pupil.turn + 1,
        corrected: (pupil.corrected ?? 0) + reply.added.filter((n) => pupil.notebook.some((f) => f.n === n && !f.from)).length,
        taughtTurns: (pupil.taughtTurns ?? 0) + (taughtFact ? 1 : 0),
        days: taughtFact ? withDay(pupil.days, localDay()) : pupil.days,
        ownWords: (pupil.ownWords ?? 0) + (reexplained && taughtFact ? 1 : 0),
        untaught: (pupil.untaught ?? 0) + (reply.move === null && reply.lines.length === 1 && reply.lines[0].text === DONT_KNOW ? 1 : 0),
        sourceRead: pupil.sourceRead === 'opened' && taughtFact ? 'taught' : pupil.sourceRead,
        chat: [...asked.chat, ...noted(reply), ...replyMessages(reply.lines, steps, Math.round((Date.now() - started) / 1000))],
      }
      save(replied)
      voice.speak(spoken(reply.lines))
      setFresh(reply.added)
      if (open && reply.added.length) setExplained(reply.added[0])
      character.current?.play(reply.events.filter((e) => !(shownNote && e === 'fact.added')))
      const visiting = taughtFact && !open && introduced ? visitQuestion(replied, replied.taughtTurns ?? 0) : null
      if (visiting !== null) await visit(replied, visiting)
    } catch {
      save(pupil)
      setDraft(message)
      setPasted(pastedPart)
      setSpokenDraft(how === 'spoken')
      setFailed('turn')
      character.current?.play(['rest'])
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
          { from: 'system', text: `Visita · ${graded.examiner} passou para perguntar. Sem nota.` },
          { from: 'question', question: { ...graded, index, answer: examAnswer(graded.answer), ungraded: true } },
        ],
      })
      if (!graded.marked.length) {
        setFolded(false)
        setDoubt((record.failed ?? []).findIndex((q) => q.index === index))
      }
    } catch {}
  }

  async function testPupil(next: PupilRecord, predicted?: number) {
    setDoubt(null)
    if (await exam.run(next, predicted)) {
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
          { from: 'system', text: `Dúvida anterior · ${open.examiner} perguntou de novo` },
          { from: 'question', question: { ...graded, index: open.index, answer: examAnswer(graded.answer), right: false, learned } },
          { from: 'pupil', text: learned ? 'Agora eu soube responder. Obrigado por me ensinar!' : 'Ainda não sei responder isso. Me explica de outro jeito?' },
        ],
      })
      character.current?.play([learned ? 'exam.answer.right' : 'exam.answer.wrong'])
      if (learned) next()
      else setExplained(undefined)
    } catch {
      setFailed('retry')
    } finally {
      setBusy(false)
    }
  }

  const counts = sectionsOf(pupil)
  const level = levelOf(pupil)
  const mission = missionOf(pupil)
  const missionAction: Partial<Record<Mission, { label: string; onSelect: () => void }>> = {
    'first-fact': { label: 'Ensinar', onSelect: () => input.current?.focus() },
    'five-facts': { label: 'Ensinar', onSelect: () => input.current?.focus() },
    'answer-why': { label: 'Responder', onSelect: () => input.current?.focus() },
    'first-exam': { label: 'Testar', onSelect: () => setStarting(pupil) },
    'solve-doubt': {
      label: 'Ver dúvida',
      onSelect: () => {
        setFolded(false)
        setDoubt(Math.max(0, firstDoubt))
      },
    },
  }
  const action = missionAction[mission]
  const speaking = preferences.teach === 'speaking' && voice.canListen
  const headOnly = headOnlyOf(pupil)
  const calm = introduced && !open && !exam.running && !busy && !starting && !choosing
  const offerSettings = calm && !preferences.settingsOffered && taught(pupil.notebook).length > 0
  const ways = !offerSettings && taught(pupil.notebook).length < 3 && !draft && calm
  const pick = (start: string) => {
    setDraft(start)
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.setSelectionRange(start.length, start.length)
    })
  }
  const closedBook = headOnly && Boolean(draft.trim())

  return (
    <main
      className={styles.room}
      data-pupil={pupil.color}
      data-welcome={welcome || undefined}
      data-offer={offering || undefined}
      data-ways={ways || undefined}
      data-exam={exam.running || undefined}
      data-doubt={open ? true : undefined}
      data-compact={writing || pupil.chat.length > 3 || undefined}
    >
      <header className={styles.top}>
        <Link className="round" href="/" aria-label="Voltar para a prateleira">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div className={styles.actions}>
          {search && (
            <button type="button" className="round" onClick={() => findSource(pupil.topic)} aria-label="Buscar fontes" disabled={closedBook}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6" />
                <path d="M20 20l-4.5-4.5" />
              </svg>
            </button>
          )}
          <button
            type="button"
            className={styles.pill}
            onClick={() => setReading(true)}
            disabled={closedBook}
            title={closedBook ? 'Aula de cabeça: o caderno abre de novo depois que você enviar.' : undefined}
          >
            Caderno <b>{counts.facts + counts.guesses}</b>
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => (isReview(pupil) ? setChoosing(true) : setStarting(pupil))}
            disabled={busy || exam.running || Boolean(starting)}
          >
            Testar
          </button>
        </div>
      </header>

      <div className={styles.hero}>
        <Pupil ref={character} color={coverColor(pupil.color)} sections={counts} seals={sealsOf(pupil)} className={styles.view} />
        {moment[0] && settled && (
          <AchievementMoment
            key={moment[0].id}
            id={moment[0].id}
            tier={moment[0].tier as Tier}
            title={titleOf(moment[0])}
            detail={moment[0].description}
            onDone={nextMoment}
          />
        )}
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
              <b>{pupil.name}</b>
              {voice.canSpeak && (
                <button
                  type="button"
                  className="round"
                  onClick={voice.toggleMute}
                  aria-pressed={voice.muted}
                  aria-label={voice.muted ? `Ouvir a voz de ${pupil.name}` : `Silenciar ${pupil.name}`}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 10v4h4l5 4V6L8 10z" />
                    {voice.muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M17 9a4 4 0 010 6" />}
                  </svg>
                </button>
              )}
            </div>
            <span className={`muted small ${styles.about}`}>
              <span>Aprendendo {pupil.topic}</span>·
              <Link href="/progress/achievements" aria-label={`Conquistas · nível ${level} de 4: ${LEVELS[level - 1].name}`}>
                <LevelMark level={level} label={LEVELS[level - 1].name} showLabel />
              </Link>
              {level === 4 && (
                <>
                  ·<Link href={`/pupils/${pupil.id}/diploma`}>Diploma</Link>
                </>
              )}
            </span>
          </>
        )}
      </div>

      <div
        className={styles.log}
        ref={log}
        aria-live="polite"
        hidden={welcome && !failed}
        data-scrolled={scrolled || undefined}
        onScroll={(e) => {
          const box = e.currentTarget
          setScrolled(box.scrollTop > 0)
          pinned.current = box.scrollHeight - box.scrollTop - box.clientHeight < 8
        }}
      >
        <p className={styles.pupil}>{greeting(pupil).join(' ')}</p>
        {pupil.chat.map((m, i) =>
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
          ) : (
            // biome-ignore lint/suspicious/noArrayIndexKey: the chat only grows, so an index is a stable key
            <div key={i} className={styles[m.from]}>
              {m.steps && m.steps.length > 0 && (
                <>
                  <StepTrail
                    steps={[]}
                    collapsed
                    summary={`${m.steps.length} ${m.steps.length === 1 ? 'passo' : 'passos'} · ${m.seconds} s`}
                    onToggle={() => setOpened(opened === i ? null : i)}
                  />
                  {opened === i && <StepTrail steps={m.steps.map((label) => ({ label, state: 'done' }))} />}
                </>
              )}
              <p>{m.text}</p>
            </div>
          ),
        )}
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
          <div className={styles.failed} role="alert">
            <p>
              {pupil.name} se distraiu e não ouviu. {failed === 'turn' ? 'Sua mensagem voltou para o campo.' : 'Manda de novo?'}
            </p>
            {failed === 'turn' && (
              <button type="submit" form="composer" className="primary" disabled={busy || !draft.trim()}>
                Mandar de novo
              </button>
            )}
          </div>
        )}
      </div>

      {open && doubt !== null && (
        <DoubtCard
          step={doubt + 1}
          total={misses.length}
          examiner={open.examiner}
          tone={toneOf(open.examiner)}
          question={open.question}
          intro={back && doubt === firstDoubt ? returningLine(back) : undefined}
          answer={open.marked.length ? open.answer : undefined}
          used={usedFacts(open.marked, pupil.notebook)}
          actions={doubtActions}
          noted={explained}
          onRetry={busy ? undefined : retry}
          collapsed={folded}
          onToggle={() => setFolded(!folded)}
          onClose={() => setDoubt(null)}
        />
      )}
      {offering && !open && !exam.running && (
        <section className={styles.invite} aria-label="Fontes">
          <div>
            <p>Quer ler uma fonte sobre {pupil.topic} antes de continuar?</p>
            <p className="muted small">Você lê e depois explica com as suas palavras.</p>
          </div>
          <div className={styles.actions}>
            <button type="button" className="quiet" onClick={() => save({ ...pupil, offered: true })}>
              Agora não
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
      {offerSettings && <SettingsCard dismiss={() => setPreferences({ settingsOffered: true })} />}
      {ways && (
        <TeachWays
          topic={pupil.topic}
          canListen={voice.canListen}
          onPick={pick}
          onSpeak={() => {
            before.current = ''
            voice.listen()
          }}
        />
      )}
      {action && !ways && !offerSettings && !open && !offering && !pupil.invited && settled && introduced && !welcome && (
        <MissionCard label="Próximo passo" line={MISSIONS[mission](pupil.name)} action={action} />
      )}
      {!open && (pupil.invited || choosing) && !exam.running && !starting && (
        <section className={styles.invite} aria-label="Próxima prova">
          <div>
            <p>Os especialistas têm perguntas novas para {pupil.name}.</p>
            <p className="muted small">São 6 perguntas diferentes sobre o mesmo assunto.</p>
            {pupil.sealed && <p className="muted small">Repetir: as mesmas 6 perguntas. Não conta para o nível nem para o diploma.</p>}
            {pupil.doubts.length > 0 && (
              <p className="muted small">As dúvidas da rodada {pupil.round ?? 1} continuam abertas. Você pode explicar antes ou depois.</p>
            )}
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setChoosing(false)
                save({ ...pupil, invited: false })
              }}
            >
              Agora não
            </button>
            {pupil.sealed && (
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  setChoosing(false)
                  setStarting({ ...pupil, invited: false })
                }}
              >
                Repetir a rodada {pupil.round ?? 1}
              </button>
            )}
            <button
              type="button"
              className="primary"
              onClick={() => {
                setChoosing(false)
                setStarting({
                  ...pupil,
                  invited: false,
                  sealed: null,
                  previous: [...(pupil.previous ?? []), ...(pupil.sealed ? [pupil.sealed] : [])],
                  visited: [],
                  round: (pupil.round ?? 1) + 1,
                })
              }}
            >
              Começar a rodada {(pupil.round ?? 1) + 1}
            </button>
          </div>
        </section>
      )}
      {starting && !exam.running && (
        <section className={styles.predict} aria-labelledby="predict-title">
          <div>
            <p className="muted small">Antes de começar</p>
            <p id="predict-title">Quantas das 6 perguntas você acha que {pupil.name} vai acertar?</p>
          </div>
          <div className={styles.actions}>
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className="quiet"
                aria-label={`${n} de 6`}
                onClick={() => {
                  setStarting(null)
                  testPupil(starting, n)
                }}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setStarting(null)
                testPupil(starting)
              }}
            >
              Pular
            </button>
          </div>
        </section>
      )}
      {exam.verdict && (
        <div className={styles.verdict} data-right={exam.verdict.right || undefined} role="status">
          <b>{exam.verdict.right ? 'Certo' : 'Errado'}</b>
          {/* biome-ignore lint/a11y/noAutofocus: the verdict's only action takes focus, so Enter moves the exam on */}
          <button type="button" className="primary" onClick={exam.advance} autoFocus>
            {exam.verdict.last ? 'Ver a nota' : 'Continuar'}
          </button>
        </div>
      )}
      <form
        id="composer"
        className={styles.composer}
        onSubmit={send}
        data-hidden={!introduced || undefined}
        data-keyboard={keyboard || undefined}
        data-speaking={speaking || undefined}
      >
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
          maxLength={500}
          autoComplete="off"
          placeholder={
            exam.running
              ? `${pupil.name} está fazendo a prova. Você volta a ensinar no fim.`
              : voice.listening
                ? 'Ouvindo…'
                : open
                  ? 'Explique com as suas palavras'
                  : `Ensine algo para ${pupil.name}…`
          }
          disabled={exam.running}
          aria-label={exam.running ? 'Campo de mensagem desativado durante a prova' : 'Sua mensagem'}
        />
        {speaking && draft.trim() && !voice.listening && (
          <button type="submit" className={`round ${styles.send}`} disabled={busy || exam.running} aria-label="Enviar">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        )}
        {voice.canListen && (speaking || voice.listening || !draft.trim()) ? (
          <button
            type="button"
            className={`round ${styles.send}`}
            data-listening={voice.listening || undefined}
            data-mic
            disabled={busy || exam.running}
            onClick={() => {
              before.current = draft.trim()
              voice.listen()
            }}
            aria-pressed={voice.listening}
            aria-label={voice.listening ? 'Parar de ouvir' : 'Falar'}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {voice.listening ? (
                <rect x="7" y="7" width="10" height="10" rx="2" />
              ) : (
                <path d="M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3" />
              )}
            </svg>
          </button>
        ) : (
          <button type="submit" className={`round ${styles.send}`} disabled={busy || exam.running || !draft.trim()} aria-label="Enviar">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        )}
      </form>
      <p className={`muted small ${styles.hint}`} data-hidden={!introduced || undefined}>
        Ele só aprende o que você explicar com as suas palavras.{' '}
        <button type="button" className={styles.toggle} aria-pressed={headOnly} onClick={() => save({ ...pupil, headOnly: !headOnly })}>
          Aula de cabeça
        </button>
        {headOnly && ' O caderno e as fontes ficam fechados enquanto você escreve. Abrem de novo depois de enviar.'}
      </p>

      {reading && (
        <Notebook
          pupil={pupil}
          fresh={fresh}
          close={() => setReading(false)}
          openDoubt={(question) => {
            const at = misses.findIndex((q) => q.question === question)
            if (at >= 0) {
              setFolded(false)
              setDoubt(at)
            }
            setReading(false)
          }}
          opened={() => save({ ...pupil, sourceRead: pupil.sourceRead ?? 'opened' })}
          printed={() => save({ ...pupil, printed: (pupil.printed ?? 0) + 1 })}
        />
      )}
      {searching && (
        <SourceSearch
          pupil={pupil}
          query={query}
          save={(sources) => save({ ...pupil, sources })}
          close={() => setSearching(false)}
          opened={() => save({ ...pupil, sourceRead: pupil.sourceRead ?? 'opened' })}
        />
      )}
    </main>
  )
}
