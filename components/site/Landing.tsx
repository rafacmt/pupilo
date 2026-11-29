import Image from 'next/image'
import Link from 'next/link'
import { COPY as t } from './copy'
import styles from './Landing.module.css'
import { LivePupil } from './LivePupil'

const REPOSITORY = 'https://github.com/rafacmt/pupilo'
const SHELF = ['pink', 'blue', 'orange', 'purple', 'cyan']
const STEPS = [
  { image: 'room', pupil: 'orange' },
  { image: 'exam', pupil: 'purple' },
  { image: 'result', pupil: 'cyan' },
]
const TABS = ['facts', 'guesses', 'doubts', 'exam']
const MOMENTS = [
  { image: 'map', pupil: 'cyan' },
  { image: 'speak', pupil: 'pink' },
  { image: 'first', pupil: 'orange' },
]
const PEOPLE = ['student-speaking', 'students-pair', 'student-adult']

/** The public page that presents Pupilo before launch. Static: it reads nothing from the browser and calls no route. */
export function Landing() {
  return (
    <div className={styles.site} lang="en">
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
              {t.demo}
            </Link>
            <a className="quiet" href="#how">
              {t.seeHow}
            </a>
          </div>
          <p className="small">{t.note}</p>
          <ul className={styles.books}>
            {SHELF.map((color) =>
              color === 'orange' ? (
                <li key={color} className={styles.character}>
                  <p className={styles.bubble}>{t.bubble}</p>
                  <LivePupil />
                </li>
              ) : (
                <li key={color}>
                  <Image src={`/site/pupil-${color}.webp`} alt="" width={440} height={500} sizes="170px" preload />
                </li>
              ),
            )}
          </ul>
        </section>
        <p className={`muted ${styles.note}`}>{t.shelf}</p>

        <section id="how" className={styles.block} aria-labelledby="how-title">
          <h2 id="how-title">{t.nav.how}</h2>
          <ol className={styles.steps}>
            {t.steps.map((step, i) => (
              <li key={step.title}>
                <div className={styles.tile} data-pupil={STEPS[i].pupil}>
                  <Image
                    className={styles.phone}
                    src={`/site/screen-${STEPS[i].image}.webp`}
                    alt={step.alt}
                    width={780}
                    height={1560}
                    sizes="(max-width: 900px) 70vw, 270px"
                  />
                </div>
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
                {t.rules.map((rule, i) => (
                  <li key={rule.title} style={{ borderColor: `var(--section-${TABS[i]})` }}>
                    <h3>{rule.title}</h3>
                    <p className="muted">{rule.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.tile} data-pupil="yellow">
              <Image
                className={styles.window}
                src="/site/screen-notebook.webp"
                alt={t.notebookAlt}
                width={1520}
                height={1376}
                sizes="(max-width: 900px) 84vw, 470px"
              />
            </div>
          </div>
          <aside className={styles.measured} aria-labelledby="measured-title">
            <div>
              <h3 id="measured-title">{t.measured.title}</h3>
              <p className={styles.figure}>{t.measured.number}</p>
            </div>
            <div>
              <p className={styles.claim}>{t.measured.text}</p>
              <p className={styles.fine}>
                {t.measured.how} <a href={`${REPOSITORY}/blob/main/experiments/red-team.md`}>{t.measured.link}</a>
              </p>
            </div>
          </aside>
        </section>

        <section className={styles.block} aria-labelledby="moments-title">
          <h2 id="moments-title">{t.momentsTitle}</h2>
          <ul className={styles.moments}>
            {t.moments.map((moment, i) => (
              <li key={moment.title} data-pupil={MOMENTS[i].pupil}>
                <Image src={`/site/moment-${MOMENTS[i].image}.webp`} alt={moment.alt} width={780} height={900} sizes="(max-width: 900px) 84vw, 290px" />
                <h3>{moment.title}</h3>
                <p>{moment.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.block} aria-labelledby="who-title">
          <div className={styles.split}>
            <div className={styles.who}>
              <h2 id="who-title">{t.who.title}</h2>
              <p className={styles.lead}>{t.who.lead}</p>
              <p className="muted">{t.who.belief}</p>
            </div>
            <div className={styles.teaching}>
              <Image
                className={styles.student}
                src="/site/student-teaching.webp"
                alt={t.who.teaching}
                width={640}
                height={640}
                sizes="(max-width: 900px) 92vw, 520px"
              />
              <Image className={styles.friend} src="/site/pupil-purple.webp" alt="" width={440} height={500} sizes="170px" />
            </div>
          </div>
          <ul className={styles.people}>
            {PEOPLE.map((image, i) => (
              <li key={image}>
                <Image src={`/site/${image}.webp`} alt={t.who.people[i]} width={640} height={640} sizes="(max-width: 700px) 60vw, 330px" />
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.launch} data-pupil="blue" aria-labelledby="soon-title">
          <div>
            <h2 id="soon-title">{t.soon}</h2>
            <p>{t.launch.text}</p>
            <Link className={styles.invert} href="/">
              {t.demo}
            </Link>
            <p className={styles.fine}>
              {t.launch.fine} <Link href="/privacy">{t.launch.privacy}</Link>
            </p>
          </div>
          <Image src="/site/pupil-yellow.webp" alt="" width={440} height={500} sizes="220px" />
        </section>

        <section className={styles.made} aria-labelledby="made-title">
          <h2 id="made-title">{t.made.title}</h2>
          <p>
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
