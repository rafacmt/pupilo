'use client'

import Image from 'next/image'
import Link from 'next/link'
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import type { PupilEvent } from '../../lib/core/events'
import { useLocale, usePageTitle } from '../../lib/i18n'
import { reducedMotion } from '../../lib/preferences'
import type { PupilColor } from '../../lib/pupils'
import { Medal } from '../achievements/Medal'
import { type ICONS, Icon as SharedIcon } from '../icons'
import { LanguageToggle } from '../shell/Corner'
import { SHELF } from '../stationery/figures'
import { PupilBook, PupilFront, ShelfBoard, ShelfBook, Stationery } from '../stationery/Stationery'
import { ButtonLink } from '../ui/Button'
import { COPY } from './copy'
import styles from './Landing.module.css'
import { LivePupil } from './LivePupil'
import { Reveal } from './Reveal'

const REPOSITORY = 'https://github.com/rafacmt/pupilo'
const SCHOOL = 'https://escola.usepupilo.com'
/** The two reviews the hero's first sentence rests on, both in `docs/sources.md`. */
const STUDIES = [
  { name: 'Roscoe & Chi (2007)', href: 'https://journals.sagepub.com/doi/abs/10.3102/0034654307309920' },
  { name: 'Lachner et al. (2022)', href: 'https://link.springer.com/article/10.1007/s10648-021-09643-4' },
]

function Icon({ name }: { name: keyof typeof ICONS }) {
  return <SharedIcon name={name} className={styles.icon} />
}

/** The position of an item in its group, for a staggered entrance. */
const nth = (i: number) => ({ '--i': i }) as CSSProperties

/** A small piece of the product's interface, drawn here as an example. */
function Piece({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className={styles.piece} aria-label={label}>
      {children}
    </figure>
  )
}

const STEP_OBJECTS = ['pencil', 'report', 'eraser'] as const
const RULE_OBJECTS = ['cards', 'ruler', 'pencil'] as const
const TABS = ['facts', 'guesses', 'doubts', 'exam']
const TAB_WIDTHS = [3, 2, 3, 4]
const tabColor = (i: number) => ({ '--tab': `var(--section-${TABS[i]})`, '--w': `var(--space-${TAB_WIDTHS[i]})` }) as CSSProperties

type Copy = (typeof COPY)['en']
const TESTIMONIALS: readonly {
  id: Exclude<keyof Copy['testimonials'], 'title'>
  name: string
  pupil?: { name: string; color: PupilColor }
  portrait: string
}[] = [
  { id: 'caroline', name: 'Caroline Agostini', pupil: { name: 'Batata Doce', color: 'yellow' }, portrait: '/testimonials/caroline.webp' },
  { id: 'pedro', name: 'Pedro Zacheu', pupil: { name: 'Abertura', color: 'pink' }, portrait: '/testimonials/pedro.webp' },
  { id: 'jucimara', name: 'Jucimara Medeiros', portrait: '/testimonials/jucimara.webp' },
]
const MARKS = ['right', 'right', 'wrong', 'wrong', 'right', 'right'] as const

const pieces = (t: Copy) => [
  <Piece key="teach" label={t.teach.label}>
    <p className={styles.bubble} style={nth(0)}>
      {t.teach.you}
    </p>
    <p className={styles.noted} style={nth(2)}>
      {t.teach.noted}
    </p>
    <p className={styles.speech} style={nth(4)}>
      {t.teach.pupil}
    </p>
  </Piece>,
  <Piece key="exam" label={t.exam.label}>
    <ul className={styles.examiners}>
      {t.exam.examiners.map((name, i) => (
        <li key={name} data-tone={i + 1} style={nth(i)}>
          {name}
        </li>
      ))}
    </ul>
    <div className={styles.card}>
      <p className={styles.asks}>
        <b>{t.exam.count}</b>
        {t.exam.examiner}
      </p>
      <p className={styles.question}>{t.exam.question}</p>
      <ul className={styles.rows}>
        {t.exam.rows.map((row, i) => (
          <li key={row} data-marked={i === 0 || undefined}>
            <span className={styles.box}>{i === 0 && <Icon name="check" />}</span>
            {row}
            {i === 0 && <span className="visually-hidden"> ({t.exam.marked})</span>}
          </li>
        ))}
      </ul>
      <p className={styles.verdict}>
        <b>{t.exam.verdict}</b>
      </p>
    </div>
  </Piece>,
  <Piece key="result" label={t.result.label}>
    <div className={styles.card}>
      <div className={styles.grade}>
        <Stationery name="star" size={64} />
        <p className={styles.score}>{t.result.score}</p>
      </div>
      <ul className={styles.marks}>
        {MARKS.map((mark, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list of six marks
          <li key={i} data-mark={mark} style={nth(i)}>
            <span className="visually-hidden">{t.result.marks[mark]}</span>
          </li>
        ))}
      </ul>
      <p className={styles.label}>{t.result.title}</p>
      <ul className={styles.doubts}>
        {t.result.doubts.map((doubt, i) => (
          <li key={doubt} style={nth(i)}>
            {doubt}
          </li>
        ))}
      </ul>
    </div>
  </Piece>,
]

/** The knowledge map as an example: facts joined in pairs, a guess joined to its two facts, two open questions apart. */
const MAP = {
  facts: [
    { n: 1, x: 96, y: 150 },
    { n: 2, x: 150, y: 78 },
    { n: 3, x: 190, y: 172 },
    { n: 4, x: 60, y: 76 },
    { n: 5, x: 236, y: 92 },
  ],
  lines: [
    [1, 2],
    [1, 4],
    [2, 5],
    [3, 5],
    [1, 3],
  ],
  guess: { n: 6, x: 262, y: 176, from: [3, 5] },
  open: [
    { x: 40, y: 190 },
    { x: 150, y: 222 },
  ],
}
const at = (n: number) => MAP.facts.find((f) => f.n === n) ?? MAP.facts[0]

function KnowledgeMap({ label }: { label: string }) {
  return (
    <svg className={styles.map} viewBox="0 0 300 250" role="img" aria-label={label}>
      {MAP.lines.map(([a, b], i) => (
        <line key={`${a}-${b}`} x1={at(a).x} y1={at(a).y} x2={at(b).x} y2={at(b).y} style={nth(i)} />
      ))}
      {MAP.guess.from.map((n) => (
        <line key={n} className={styles.derived} x1={at(n).x} y1={at(n).y} x2={MAP.guess.x} y2={MAP.guess.y} style={nth(6)} />
      ))}
      {MAP.facts.map((f, i) => (
        <g key={f.n} className={styles.node} style={nth(i)}>
          <circle className={styles.fact} cx={f.x} cy={f.y} r="19" />
          <text x={f.x} y={f.y}>
            {f.n}
          </text>
        </g>
      ))}
      <g className={styles.node} style={nth(5)}>
        <circle className={styles.guess} cx={MAP.guess.x} cy={MAP.guess.y} r="19" />
        <text x={MAP.guess.x} y={MAP.guess.y}>
          {MAP.guess.n}
        </text>
      </g>
      {MAP.open.map((q, i) => (
        <g key={q.x} className={styles.node} style={nth(6 + i)}>
          <circle className={styles.open} cx={q.x} cy={q.y} r="17" />
          <text x={q.x} y={q.y}>
            ?
          </text>
        </g>
      ))}
    </svg>
  )
}

const moments = (t: Copy) => [
  <KnowledgeMap key="map" label={t.map} />,
  <Piece key="voice" label={t.speaking}>
    <div className={styles.composer}>
      <span>{t.listening}</span>
      <span className={styles.mic}>
        <Icon name="stop" />
      </span>
    </div>
  </Piece>,
  <div key="blank" className={styles.awake}>
    <LivePupil asleep />
  </div>,
  <Piece key="medals" label={t.medals.label}>
    <ul className={styles.medals}>
      {(['facts', 'spoken', 'connected'] as const).map((id, i) => (
        <li key={id} style={nth(i)}>
          <Medal id={id} tier={(i + 1) as 1 | 2 | 3} />
          {t.medals.tiers[i]}
        </li>
      ))}
    </ul>
  </Piece>,
]

/** The hero lesson's beats: when each line shows, in ms from the start, and what the pupil plays then. */
const BEATS: [number, PupilEvent[]?][] = [[400], [1300, ['fact.added']], [2900], [3700, ['question.asked']]]
const HOLD = 9000
const LOOP = HOLD + 1200

/**
 * The lesson under the hero as a small scene: the user's message is sent, the receipt comes, the pupil reacts and
 * answers in two lines. It plays when the stage comes into view and again after a pause while it stays there. Before
 * it runs, and with reduced motion, every line is shown as the final state.
 */
function Lesson({ t }: { t: Copy }) {
  const stage = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<number | null>(null)
  const [cue, setCue] = useState<PupilEvent[]>()
  useEffect(() => {
    if (!stage.current || reducedMotion()) return
    let timers: ReturnType<typeof setTimeout>[] = []
    const stop = () => {
      for (const timer of timers) clearTimeout(timer)
      timers = []
    }
    const play = () => {
      setStep(0)
      timers = BEATS.map(([at, events], i) =>
        setTimeout(() => {
          setStep(i + 1)
          if (events) setCue(events)
        }, at),
      )
      timers.push(
        setTimeout(() => setStep(0), HOLD),
        setTimeout(play, LOOP),
      )
    }
    setStep(0)
    const observer = new IntersectionObserver(
      ([entry]) => {
        stop()
        if (entry.isIntersecting) play()
      },
      { threshold: 0.5 },
    )
    observer.observe(stage.current)
    return () => {
      stop()
      observer.disconnect()
    }
  }, [])
  const hidden = (beat: number) => (step !== null && step < beat) || undefined
  return (
    <div ref={stage} className={`${styles.stage} paper`} style={nth(5)}>
      <Stationery name="cards" size={72} className={styles.prop} />
      <Stationery name="pencil" size={72} className={styles.prop} />
      <Piece label={t.lesson.label}>
        <p className={styles.speaker} data-hidden={hidden(1)}>
          {t.lesson.youLabel}
        </p>
        <p className={styles.me} data-hidden={hidden(1)}>
          {t.lesson.you}
        </p>
        <p className={styles.noted} data-hidden={hidden(2)}>
          {t.lesson.noted}
        </p>
      </Piece>
      <LivePupil cue={cue} />
      <Piece label={t.lesson.label}>
        <p className={styles.speaker} data-hidden={hidden(3)}>
          {t.lesson.pupilLabel}
        </p>
        {t.lesson.pupil.map((line, i) => (
          <p key={line} className={styles.says} data-hidden={hidden(3 + i)}>
            {line}
          </p>
        ))}
      </Piece>
    </div>
  )
}

/** The public page, in Brazilian Portuguese until the browser's language preference is available. */
export function Landing() {
  const language = useLocale()
  const t = COPY[language]
  usePageTitle(t.tabTitle)
  const PIECES = pieces(t)
  const MOMENTS = moments(t)
  return (
    <div className={styles.site} lang={language === 'pt' ? 'pt-BR' : 'en'} data-pupil="orange" data-site>
      <Reveal />
      <header className={styles.top}>
        <Link className={styles.brand} href="/" prefetch={false}>
          <PupilFront />
          Pupilo
        </Link>
        <nav className={styles.nav} aria-label={t.nav.label}>
          <a href="#how">{t.nav.how}</a>
          <Link href="/settings/privacy">{t.nav.privacy}</Link>
          <a href={REPOSITORY}>
            GitHub
            <Icon name="out" />
          </a>
        </nav>
        <LanguageToggle className={styles.language} />
        <ButtonLink variant="primary" href="/app" prefetch={false}>
          {t.nav.try}
        </ButtonLink>
      </header>

      <main>
        <section className={styles.hero}>
          <h1>{t.title}</h1>
          <p className={styles.lead}>{t.lead}</p>
          <p className="muted small">
            {t.sources.label} <a href={STUDIES[0].href}>{STUDIES[0].name}</a>, <a href={STUDIES[1].href}>{STUDIES[1].name}</a>. {t.sources.measured}{' '}
            <a href={`${REPOSITORY}/blob/main/experiments/red-team.md`}>{t.sources.experiment}</a>.
          </p>
          <div className={styles.actions}>
            <ButtonLink variant="primary" href="/app" prefetch={false}>
              {t.nav.try}
            </ButtonLink>
            <a className="quiet" href="#how">
              {t.seeHow}
              <Icon name="down" />
            </a>
          </div>
          <p className="muted small">{t.note}</p>
          <Lesson t={t} />
        </section>

        <section id="how" className={styles.block} aria-labelledby="how-title">
          <h2 id="how-title" data-reveal>
            {t.nav.how}
          </h2>
          <p className={`muted ${styles.howLead}`} data-reveal>
            {t.howLead}
          </p>
          <ol className={styles.steps}>
            {t.steps.map((step, i) => (
              <li key={STEP_OBJECTS[i]} data-reveal style={nth(i)}>
                <div className={styles.well}>{PIECES[i]}</div>
                <Stationery name={STEP_OBJECTS[i]} size={64} />
                <h3>
                  <span className={styles.number} aria-hidden="true">
                    {i + 1}
                  </span>
                  {step.title}
                </h3>
                <p className="muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.block} aria-labelledby="notebook-title">
          <div className={styles.split}>
            <div className={styles.rules} data-reveal>
              <h2 id="notebook-title">{t.rulesTitle}</h2>
              <ul>
                {t.rules.map((rule, i) => (
                  <li key={rule.title} className={styles.rule}>
                    {i < RULE_OBJECTS.length ? <Stationery name={RULE_OBJECTS[i]} size={56} /> : <PupilBook className={styles.closed} />}
                    <h3>{rule.title}</h3>
                    <p className="muted">{rule.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.well} data-reveal>
              <Piece label={t.notebook.label}>
                <div className={styles.page}>
                  <p className={styles.question}>{t.notebook.title}</p>
                  <p className="muted small">{t.notebook.counts}</p>
                  <ol className={styles.facts}>
                    {t.notebook.facts.map((fact, i) => (
                      <li key={fact.text} style={nth(i)}>
                        {fact.text}
                        <small>
                          <Icon name={fact.how as 'spoken' | 'typed'} />
                          {t.notebook.origin[fact.how as 'spoken' | 'typed']}
                        </small>
                      </li>
                    ))}
                    <li style={nth(t.notebook.facts.length)}>
                      {t.notebook.guess}
                      <small>
                        <Icon name="linked" />
                        {t.notebook.because}
                      </small>
                    </li>
                  </ol>
                  <ul className={styles.tabs} aria-hidden="true">
                    {t.notebook.tabs.map((tab, i) => (
                      <li key={tab} style={tabColor(i)} />
                    ))}
                  </ul>
                </div>
                <ul className={styles.legend}>
                  {t.notebook.tabs.map((tab, i) => (
                    <li key={tab} style={tabColor(i)}>
                      {tab}
                    </li>
                  ))}
                </ul>
              </Piece>
            </div>
          </div>
          <aside className={styles.measured} aria-labelledby="measured-title" data-reveal>
            <Stationery name="ruler" size={72} />
            <div>
              <h3 id="measured-title">{t.measured.title}</h3>
              <p className={styles.figure}>{t.measured.number}</p>
            </div>
            <div>
              <p>{t.measured.text}</p>
              <p className="muted small">
                {t.measured.how} <a href={`${REPOSITORY}/blob/main/experiments/red-team.md`}>{t.measured.link}</a>
              </p>
            </div>
          </aside>
        </section>

        <section className={styles.block} aria-labelledby="moments-title">
          <h2 id="moments-title" data-reveal>
            {t.momentsTitle}
          </h2>
          <ul className={styles.moments}>
            {t.moments.map((moment, i) => (
              <li key={MOMENTS[i].key} data-reveal style={nth(i % 2)}>
                <div className={styles.well}>{MOMENTS[i]}</div>
                <h3>{moment.title}</h3>
                <p className="muted">{moment.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${styles.block} ${styles.split}`} aria-labelledby="who-title">
          <div className={styles.who} data-reveal>
            <h2 id="who-title">{t.who.title}</h2>
            <p className={styles.lead}>{t.who.lead}</p>
            <p className="muted">{t.who.belief}</p>
            <p className="muted small">{t.who.shelf}</p>
          </div>
          <div className={styles.bookcase} style={{ '--book': SHELF.book, '--below': SHELF.below } as CSSProperties} data-reveal>
            {[0, 3].map((from) => (
              <div key={from} className={styles.shelf}>
                <div className={styles.books} aria-hidden="true">
                  <ShelfBoard className={styles.board} />
                  {t.who.pupils.slice(from, from + 3).map((pupil, i) => (
                    <span key={pupil.color} data-pupil={pupil.color} style={nth(from + i)}>
                      <ShelfBook />
                    </span>
                  ))}
                </div>
                <ul className={styles.labels}>
                  {t.who.pupils.slice(from, from + 3).map((pupil) => (
                    <li key={pupil.color}>
                      <b>{pupil.name}</b>
                      <span className="muted">{pupil.topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.block} aria-labelledby="testimonials-title">
          <h2 id="testimonials-title" data-reveal>
            {t.testimonials.title}
          </h2>
          <ul className={styles.testimonials}>
            {TESTIMONIALS.map(({ id, name, pupil, portrait }, i) => (
              <li key={id} data-pupil={pupil?.color} data-reveal style={nth(i)}>
                <figure className={styles.testimonial}>
                  <blockquote>“{t.testimonials[id].quote}”</blockquote>
                  <figcaption className={styles.testimonialCredit}>
                    <span className={styles.testimonialPair}>
                      <Image className={styles.testimonialPortrait} src={portrait} alt="" width={64} height={64} sizes="(max-width: 700px) 48px, 64px" />
                      {pupil && <PupilBook className={styles.testimonialPupil} />}
                    </span>
                    <span className={styles.testimonialNames}>
                      <strong>{name}</strong>
                      <span className="muted">
                        {pupil && `${pupil.name} · `}
                        {t.testimonials[id].detail}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.block} aria-labelledby="school-title">
          <h2 id="school-title" data-reveal>
            {t.school.title}
          </h2>
          <p className={`muted ${styles.howLead}`} data-reveal>
            {t.school.lead}
          </p>
          <ul className={styles.school} data-reveal>
            {t.school.points.map((point) => (
              <li key={point.title}>
                <h3>{point.title}</h3>
                <p className="muted">{point.text}</p>
              </li>
            ))}
          </ul>
          <p className={styles.schoolDemo} data-reveal>
            <ButtonLink variant="primary" href={SCHOOL} prefetch={false}>
              {t.school.account}
            </ButtonLink>
            <a className="quiet" href={`${SCHOOL}/#demo`}>
              {t.school.demo}
            </a>
            <span className="muted small">{t.school.fine}</span>
          </p>
        </section>

        <section className={`${styles.launch} ruled`} aria-labelledby="launch-title" data-reveal>
          <h2 id="launch-title">{t.launch.title}</h2>
          <p className={styles.lead}>{t.launch.text}</p>
          <ButtonLink variant="primary" href="/app" prefetch={false}>
            {t.nav.try}
          </ButtonLink>
          <p className="muted small">
            {t.launch.fine} <Link href="/settings/privacy">{t.launch.privacy}</Link>
          </p>
        </section>

        <section className={styles.made} aria-labelledby="made-title">
          <h2 id="made-title">{t.made.title}</h2>
          <p className="muted">
            {t.made.text} <a href={REPOSITORY}>{t.made.link}</a>
          </p>
          <p className="muted">
            {t.made.contact} <a href="mailto:tech@usepupilo.com">tech@usepupilo.com</a>
          </p>
        </section>
      </main>

      <footer className={styles.foot}>
        <span className={styles.brand}>
          <PupilFront />
          Pupilo
        </span>
        <nav aria-label={t.foot.label}>
          <Link href="/app" prefetch={false}>
            {t.foot.app}
          </Link>
          <a href={SCHOOL}>{t.foot.school}</a>
          <Link href="/about">{t.nav.how}</Link>
          <Link href="/precos">{t.foot.pricing}</Link>
          <Link href="/termos">{t.foot.terms}</Link>
          <a href="/llms.txt">{t.foot.agents}</a>
          <Link href="/privacidade">{t.nav.privacy}</Link>
          <a href={REPOSITORY}>
            GitHub
            <Icon name="out" />
          </a>
        </nav>
      </footer>
    </div>
  )
}
