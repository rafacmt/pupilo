import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { GLYPHS } from '../achievements/glyphs'
import { SealMark } from '../achievements/SealMark'
import { COPY as t } from './copy'
import styles from './Landing.module.css'
import { LivePupil } from './LivePupil'
import { Reveal } from './Reveal'

const REPOSITORY = 'https://github.com/rafacmt/pupilo'

/** One set: stroke-only paths on a 24 grid with round caps. The first four are the product's own glyphs. */
const ICONS = {
  notebook: GLYPHS.facts,
  book: GLYPHS['source-read'],
  spoken: GLYPHS.spoken,
  linked: GLYPHS.connected,
  typed: 'M5 7h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM8 11h.01M12 11h.01M16 11h.01M9 14h6',
  shield: 'M12 3l7 3v5.5c0 4.2-2.8 7.6-7 9.5-4.2-1.9-7-5.3-7-9.5V6z',
  pencil: 'M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5zM13.5 7l3 3',
  check: 'M6 12.5l4 4 8-9',
  stop: 'M8 8h8v8H8z',
  out: 'M8 16l8-8M9.5 8H16v6.5',
  down: 'M12 5v14M6 13l6 6 6-6',
}

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}

/** The position of an item in its group, for a staggered entrance. */
const nth = (i: number) => ({ '--i': i }) as CSSProperties

/** A small piece of the product's interface, drawn here in English as an example. */
function Piece({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className={styles.piece} aria-label={label}>
      {children}
    </figure>
  )
}

const RULE_ICONS = ['notebook', 'shield', 'pencil', 'book'] as const
const TABS = ['facts', 'guesses', 'doubts', 'exam']
const TAB_WIDTHS = [3, 2, 3, 4]
const tabColor = (i: number) => ({ '--tab': `var(--section-${TABS[i]})`, '--w': `var(--space-${TAB_WIDTHS[i]})` }) as CSSProperties

const PIECES = [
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
            {i === 0 && <span className={styles.hidden}> ({t.exam.marked})</span>}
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
      <p className={styles.score}>{t.result.score}</p>
      <ul className={styles.marks}>
        {t.result.marks.map((mark, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list of six marks
          <li key={i} data-mark={mark} style={nth(i)}>
            <span className={styles.hidden}>{mark}</span>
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

function KnowledgeMap() {
  return (
    <svg className={styles.map} viewBox="0 0 300 250" role="img" aria-label={t.map}>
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

const MOMENTS = [
  <KnowledgeMap key="map" />,
  <Piece key="voice" label={t.speaking}>
    <div className={styles.composer}>
      <span>{t.listening}</span>
      <span className={styles.mic}>
        <Icon name="stop" />
      </span>
    </div>
  </Piece>,
  <div key="blank" className={styles.awake} role="img" aria-label={t.blank}>
    <Image src="/site/awake-blank.webp" alt="" width={486} height={620} sizes="180px" />
    <Image className={styles.eyes} src="/site/awake-pupil.webp" alt="" width={486} height={620} sizes="180px" />
  </div>,
  <div key="seals" className={styles.cover} role="img" aria-label={t.seals}>
    {(['facts', 'spoken', 'connected'] as const).map((id, i) => (
      <span key={id} style={nth(i)}>
        <SealMark id={id} tier={(3 - i) as 1 | 2 | 3} />
      </span>
    ))}
  </div>,
]

/** The public page that presents Pupilo before launch. Static: it reads nothing from the browser and calls no route. */
export function Landing() {
  return (
    <div className={styles.site} lang="en" data-pupil="orange" data-site>
      <Reveal />
      <header className={styles.top}>
        <Link className={styles.brand} href="/site">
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
        <Link className="primary" href="/">
          {t.nav.try}
        </Link>
      </header>

      <main>
        <section className={styles.hero}>
          <p className={styles.soon} style={nth(0)}>
            {t.soon}
          </p>
          <h1 style={nth(1)}>{t.title}</h1>
          <p className={styles.lead} style={nth(2)}>
            {t.lead}
          </p>
          <div className={styles.actions} style={nth(3)}>
            <Link className="primary" href="/">
              {t.nav.try}
            </Link>
            <a className="quiet" href="#how">
              {t.seeHow}
              <Icon name="down" />
            </a>
          </div>
          <p className="muted small" style={nth(4)}>
            {t.note}
          </p>
          <div className={`${styles.stage} ${styles.paper}`} style={nth(5)}>
            <Piece label={t.lesson.label}>
              <p className={styles.bubble} style={nth(8)}>
                {t.lesson.you}
              </p>
              <p className={styles.noted} style={nth(11)}>
                {t.lesson.noted}
              </p>
            </Piece>
            <LivePupil />
            <Piece label={t.lesson.label}>
              {t.lesson.pupil.map((line, i) => (
                <p key={line} className={styles.speech} style={nth(14 + i * 2)}>
                  {line}
                </p>
              ))}
            </Piece>
          </div>
        </section>

        <section id="how" className={styles.block} aria-labelledby="how-title">
          <h2 id="how-title" data-reveal>
            {t.nav.how}
          </h2>
          <ol className={styles.steps}>
            {t.steps.map((step, i) => (
              <li key={step.title} data-reveal style={nth(i)}>
                <div className={`${styles.well} ${styles.paper}`}>{PIECES[i]}</div>
                <span className={styles.number} aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{step.title}</h3>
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
                    <span className={styles.tile}>
                      <Icon name={RULE_ICONS[i]} />
                    </span>
                    <h3>{rule.title}</h3>
                    <p className="muted">{rule.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${styles.well} ${styles.paper}`} data-reveal>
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
                          {fact.how}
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
              <li key={moment.title} data-reveal style={nth(i % 2)}>
                <div className={`${styles.well} ${styles.paper}`}>{MOMENTS[i]}</div>
                <h3>{moment.title}</h3>
                <p className="muted">{moment.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.block} aria-labelledby="who-title">
          <div className={styles.who} data-reveal>
            <h2 id="who-title">{t.who.title}</h2>
            <p className={styles.lead}>{t.who.lead}</p>
            <p className="muted">{t.who.belief}</p>
          </div>
          <ul className={styles.shelf} data-reveal>
            {t.who.pupils.map((pupil, i) => (
              <li key={pupil.color} style={nth(i)}>
                <Image src={`/site/pupil-${pupil.color}.webp`} alt="" width={440} height={500} sizes="(max-width: 700px) 30vw, 170px" />
                <b>{pupil.name}</b>
                <span className="muted small">{pupil.topic}</span>
              </li>
            ))}
          </ul>
          <p className={`muted small ${styles.caption}`}>{t.who.shelf}</p>
        </section>

        <section className={`${styles.launch} ${styles.ruled}`} aria-labelledby="soon-title" data-reveal>
          <h2 id="soon-title">{t.soon}</h2>
          <p className={styles.lead}>{t.launch.text}</p>
          <Link className="primary" href="/">
            {t.nav.try}
          </Link>
          <p className="muted small">
            {t.launch.fine} <Link href="/settings/privacy">{t.launch.privacy}</Link>
          </p>
        </section>

        <section className={styles.made} aria-labelledby="made-title">
          <h2 id="made-title">{t.made.title}</h2>
          <p className="muted">
            {t.made.text} <a href={REPOSITORY}>{t.made.link}</a>
          </p>
        </section>
      </main>

      <footer className={styles.foot}>
        <span className={styles.brand}>Pupilo</span>
        <nav aria-label={t.foot.label}>
          <Link href="/">{t.foot.demo}</Link>
          <Link href="/settings/about">{t.nav.how}</Link>
          <Link href="/settings/privacy">{t.nav.privacy}</Link>
          <a href={REPOSITORY}>
            GitHub
            <Icon name="out" />
          </a>
        </nav>
      </footer>
    </div>
  )
}
