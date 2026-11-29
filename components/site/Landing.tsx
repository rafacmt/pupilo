import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { COPY as t } from './copy'
import styles from './Landing.module.css'
import { LivePupil } from './LivePupil'

const REPOSITORY = 'https://github.com/rafacmt/pupilo'

const ICONS = {
  spoken: 'M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3',
  typed: 'M5 7h14a1 1 0 011 1v8a1 1 0 01-1 1H5a1 1 0 01-1-1V8a1 1 0 011-1zM8 11h.01M12 11h.01M16 11h.01M9 14h6',
  check: 'M6 12.5l4 4 8-9',
  stop: 'M8 8h8v8H8z',
}

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}

/** A small piece of the product's interface, drawn here in English as an example. */
function Piece({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className={styles.piece} aria-label={label}>
      {children}
    </figure>
  )
}

function Turn({ you, noted, pupil }: { you: string; noted: string; pupil: string[] }) {
  return (
    <>
      <p className={styles.bubble}>{you}</p>
      <p className={styles.noted}>{noted}</p>
      {pupil.map((line) => (
        <p key={line} className={styles.speech}>
          {line}
        </p>
      ))}
    </>
  )
}

const PIECES = [
  <Piece key="teach" label={t.teach.label}>
    <Turn you={t.teach.you} noted={t.teach.noted} pupil={[t.teach.pupil]} />
  </Piece>,
  <Piece key="exam" label={t.exam.label}>
    <div className={styles.card}>
      <p className={styles.asks}>
        <b>{t.exam.count}</b>
        <span className={styles.dot} />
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
          <li key={i} data-mark={mark}>
            <span className={styles.hidden}>{mark}</span>
          </li>
        ))}
      </ul>
      <p className={styles.label}>{t.result.title}</p>
      <ul className={styles.doubts}>
        {t.result.doubts.map((doubt) => (
          <li key={doubt}>{doubt}</li>
        ))}
      </ul>
    </div>
  </Piece>,
]

/** The knowledge map as an example: facts on the left of each pair are joined; the two open questions have no line. */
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
      {MAP.lines.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={at(a).x} y1={at(a).y} x2={at(b).x} y2={at(b).y} />
      ))}
      {MAP.guess.from.map((n) => (
        <line key={n} className={styles.derived} x1={at(n).x} y1={at(n).y} x2={MAP.guess.x} y2={MAP.guess.y} />
      ))}
      {MAP.facts.map((f) => (
        <g key={f.n}>
          <circle className={styles.fact} cx={f.x} cy={f.y} r="19" />
          <text x={f.x} y={f.y}>
            {f.n}
          </text>
        </g>
      ))}
      <circle className={styles.guess} cx={MAP.guess.x} cy={MAP.guess.y} r="19" />
      <text x={MAP.guess.x} y={MAP.guess.y}>
        {MAP.guess.n}
      </text>
      {MAP.open.map((q) => (
        <g key={q.x}>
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
  <Image key="blank" className={styles.blank} src="/site/pupil-blank.webp" alt={t.blank} width={480} height={420} sizes="200px" />,
]

/** The public page that presents Pupilo before launch. Static: it reads nothing from the browser and calls no route. */
export function Landing() {
  return (
    <div className={styles.site} lang="en" data-pupil="orange">
      <header className={styles.top}>
        <Link className={styles.brand} href="/site">
          Pupilo
        </Link>
        <nav className={styles.nav} aria-label={t.nav.label}>
          <a href="#how">{t.nav.how}</a>
          <Link href="/privacy">{t.nav.privacy}</Link>
          <a href={REPOSITORY}>GitHub</a>
        </nav>
        <Link className="primary" href="/">
          {t.nav.try}
        </Link>
      </header>

      <main>
        <section className={styles.hero}>
          <p className={styles.soon}>{t.soon}</p>
          <h1>{t.title}</h1>
          <p className={styles.lead}>{t.lead}</p>
          <div className={styles.actions}>
            <Link className="primary" href="/">
              {t.nav.try}
            </Link>
            <a className="quiet" href="#how">
              {t.seeHow}
            </a>
          </div>
          <p className="muted small">{t.note}</p>
          <div className={styles.stage}>
            <Piece label={t.lesson.label}>
              <p className={styles.bubble}>{t.lesson.you}</p>
              <p className={styles.noted}>{t.lesson.noted}</p>
            </Piece>
            <LivePupil />
            <Piece label={t.lesson.label}>
              {t.lesson.pupil.map((line) => (
                <p key={line} className={styles.speech}>
                  {line}
                </p>
              ))}
            </Piece>
          </div>
        </section>

        <section id="how" className={styles.block} aria-labelledby="how-title">
          <h2 id="how-title">{t.nav.how}</h2>
          <ol className={styles.steps}>
            {t.steps.map((step, i) => (
              <li key={step.title}>
                <div className={styles.well}>{PIECES[i]}</div>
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
            <div className={styles.rules}>
              <h2 id="notebook-title">{t.rulesTitle}</h2>
              <ul>
                {t.rules.map((rule) => (
                  <li key={rule.title} className={styles.rule}>
                    <h3>{rule.title}</h3>
                    <p className="muted">{rule.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.well}>
              <Piece label={t.notebook.label}>
                <div className={styles.page}>
                  <p className={styles.question}>{t.notebook.title}</p>
                  <p className="muted small">{t.notebook.counts}</p>
                  <ol className={styles.facts}>
                    {t.notebook.facts.map((fact) => (
                      <li key={fact.text}>
                        {fact.text}
                        <small>
                          <Icon name={fact.how as 'spoken' | 'typed'} />
                          {fact.how}
                        </small>
                      </li>
                    ))}
                    <li>
                      {t.notebook.guess}
                      <small>{t.notebook.because}</small>
                    </li>
                  </ol>
                </div>
              </Piece>
            </div>
          </div>
          <aside className={styles.measured} aria-labelledby="measured-title">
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
          <h2 id="moments-title">{t.momentsTitle}</h2>
          <ul className={styles.steps}>
            {t.moments.map((moment, i) => (
              <li key={moment.title}>
                <div className={styles.well}>{MOMENTS[i]}</div>
                <h3>{moment.title}</h3>
                <p className="muted">{moment.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.block} aria-labelledby="who-title">
          <div className={styles.who}>
            <h2 id="who-title">{t.who.title}</h2>
            <p className={styles.lead}>{t.who.lead}</p>
            <p className="muted">{t.who.belief}</p>
          </div>
          <ul className={styles.shelf}>
            {t.who.pupils.map((pupil) => (
              <li key={pupil.color}>
                <Image src={`/site/pupil-${pupil.color}.webp`} alt="" width={440} height={500} sizes="(max-width: 700px) 30vw, 170px" />
                <b>{pupil.name}</b>
                <span className="muted small">{pupil.topic}</span>
              </li>
            ))}
          </ul>
          <p className={`muted small ${styles.caption}`}>{t.who.shelf}</p>
        </section>

        <section className={styles.launch} aria-labelledby="soon-title">
          <h2 id="soon-title">{t.soon}</h2>
          <p className={styles.lead}>{t.launch.text}</p>
          <Link className="primary" href="/">
            {t.nav.try}
          </Link>
          <p className="muted small">
            {t.launch.fine} <Link href="/privacy">{t.launch.privacy}</Link>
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
          <Link href="/about">{t.nav.how}</Link>
          <Link href="/privacy">{t.nav.privacy}</Link>
          <a href={REPOSITORY}>GitHub</a>
        </nav>
      </footer>
    </div>
  )
}
