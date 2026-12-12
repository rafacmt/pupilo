'use client'

import type { CSSProperties } from 'react'
import { progressOf, titleOf } from '../../lib/achievements'
import { ACHIEVEMENTS as BADGES, personalPoints, tierName } from '../../lib/badges'
import type { Locale } from '../../lib/core/locale'
import { personalPupils } from '../../lib/examples'
import { useLocale, useText } from '../../lib/i18n'
import { TITLES, titleFor } from '../../lib/levels'
import type { Origin } from '../../lib/origin'
import { AREAS, type PupilRecord } from '../../lib/pupils'
import { useBadges, usePreferences, usePupils } from '../../lib/storage'
import { AchievementsPanel } from '../achievements/AchievementsPanel'
import { Badge } from '../achievements/Badge'
import type { Tier } from '../achievements/seal'
import { Icon } from '../icons'
import { Card, Empty } from '../shell/Card'
import { List, ListRow } from '../shell/ListRow'
import { Pill } from '../shell/Pill'
import { Section } from '../shell/Section'
import { Stationery, type StationeryName } from '../stationery/Stationery'
import { ButtonLink } from '../ui/Button'
import { OriginMark } from '../voice/OriginMark'
import styles from './Insights.module.css'
import { type Insights as Summary, summarise } from './summary'

const ORIGINS: Origin[] = ['spoken', 'typed', 'pasted']
const dayName = (day: string, locale: Locale) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en-US', { day: 'numeric', month: 'long' })
}

const TEXT = {
  pt: {
    weekdays: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'],
    tiles: [
      ['fato ensinado', 'fatos ensinados', 'Frases suas no caderno, sem os palpites do pupilo.'],
      ['tema', 'temas', 'Assuntos diferentes entre os seus pupilos.'],
      ['prova feita', 'provas feitas', 'Provas dos especialistas, de todas as rodadas.'],
      ['dúvida aberta', 'dúvidas abertas', 'Perguntas de prova que ainda esperam uma explicação.'],
      ['fato trocado', 'fatos trocados', 'Fatos que você trocou depois de ensinar.'],
      ['dúvida resolvida', 'dúvidas resolvidas', 'Perguntas que o pupilo errou numa prova e acertou depois.'],
    ],
    yourTitle: 'Seu título',
    firstTitle: 'Seu primeiro título',
    next: (name: string) => `Próximo: ${name}.`,
    top: 'É o título mais alto.',
    teach: 'Ensinar um pupilo',
    goalLine: 'Nada conquistado ainda. Estas são as primeiras metas, e tudo aqui conta só os pupilos que você criar.',
    seeAll: 'Ver todas',
    achievementsLine: (earned: number, all: number) => `${earned} de ${all} conquistas. As próximas mostram o que falta.`,
    badgesShort: (points: number, earned: number, all: number) =>
      `${points} ${points === 1 ? 'ponto' : 'pontos'} · ${earned} de ${all} insígnias. Cada uma libera um acessório.`,
    releases: (reward: string) => `Libera: ${reward}`,
    released: (reward: string) => `Liberou: ${reward}`,
    answeredTitle: 'Perguntas respondidas',
    answeredLine: 'Vezes em que você respondeu a uma pergunta do pupilo e a resposta entrou no caderno.',
    of: ' de ',
    noneYet: 'Ainda nenhuma',
    daysTitle: 'Dias com aula',
    daysLine: 'Dias em que você ensinou pelo menos um fato novo a algum pupilo.',
    days: (n: number): string => (n === 1 ? 'dia' : 'dias'),
    weeks: 'Últimas quatro semanas.',
    lessonOn: (day: string) => `Aula em ${day}`,
    noLesson: 'Nenhum dia com aula nas últimas quatro semanas.',
    undated: 'Pupilos criados antes desta versão não guardaram os dias de aula, por isso não entram nesta conta.',
    numbers: 'Em números',
    counted: 'Contado a partir do que está guardado neste navegador, somando todos os seus pupilos.',
    howTitle: 'Como você ensina',
    howLine: 'Somando todos os seus pupilos.',
    howCard: 'Falado, digitado ou colado',
    byArea: 'Por área',
    byAreaLine: 'Um assunto que você mesmo escreveu conta em Outros assuntos.',
    area: 'Área',
    facts: 'Fatos',
    exams: 'Provas',
    other: 'Outros assuntos',
    emptyTitle: 'Ainda não há nada para mostrar',
    emptyText: 'Crie um pupilo e ensine um assunto. O que você ensinou aparece aqui.',
    create: 'Criar um pupilo',
    badgeDid: (did: string, reward: string) => `${did}. Liberou: ${reward}.`,
    badgeHow: (how: string, reward: string) => `${how}. Libera: ${reward}.`,
    badges: 'Insígnias',
    badgesLine: (points: number, earned: number, all: number) =>
      `${points} ${points === 1 ? 'ponto' : 'pontos'} · ${earned} de ${all} insígnias. Cada uma libera um acessório, que você põe num pupilo em “…” › Acessórios.`,
    earned: 'Conquistadas',
    toEarn: 'Para conquistar',
    achievements: 'Conquistas',
    achievementsCount: (earned: number, all: number) => `${earned} de ${all} conquistas`,
    noAchievement: 'Nenhuma conquista ainda',
    noAchievementText: 'A primeira chega quando você ensinar o primeiro fato a um pupilo.',
  },
  en: {
    weekdays: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    tiles: [
      ['fact taught', 'facts taught', 'Your sentences in the notebook, without the pupil’s guesses.'],
      ['topic', 'topics', 'Different subjects across your pupils.'],
      ['exam taken', 'exams taken', 'Exams by the examiners, from every round.'],
      ['open question', 'open questions', 'Exam questions still waiting for an explanation.'],
      ['fact changed', 'facts changed', 'Facts you changed after teaching them.'],
      ['question solved', 'questions solved', 'Questions the pupil got wrong in an exam and right later.'],
    ],
    yourTitle: 'Your title',
    firstTitle: 'Your first title',
    next: (name: string) => `Next: ${name}.`,
    top: 'It is the highest title.',
    teach: 'Teach a pupil',
    goalLine: 'Nothing earned yet. These are the first goals, and everything here counts only the pupils you create.',
    seeAll: 'See all',
    achievementsLine: (earned: number, all: number) => `${earned} of ${all} achievements. The next ones show what is left.`,
    badgesShort: (points: number, earned: number, all: number) =>
      `${points} ${points === 1 ? 'point' : 'points'} · ${earned} of ${all} badges. Each one releases an accessory.`,
    releases: (reward: string) => `Releases: ${reward}`,
    released: (reward: string) => `Released: ${reward}`,
    answeredTitle: 'Questions answered',
    answeredLine: 'Times you answered a question from the pupil and the answer went into the notebook.',
    of: ' of ',
    noneYet: 'None yet',
    daysTitle: 'Days with a lesson',
    daysLine: 'Days you taught at least one new fact to a pupil.',
    days: (n: number) => (n === 1 ? 'day' : 'days'),
    weeks: 'Last four weeks.',
    lessonOn: (day: string) => `Lesson on ${day}`,
    noLesson: 'No day with a lesson in the last four weeks.',
    undated: 'Pupils created before this version did not keep their lesson days, so they are not in this count.',
    numbers: 'In numbers',
    counted: 'Counted from what is stored in this browser, adding up all your pupils.',
    howTitle: 'How you teach',
    howLine: 'Adding up all your pupils.',
    howCard: 'Spoken, typed or pasted',
    byArea: 'By area',
    byAreaLine: 'A topic you wrote yourself counts under Other topics.',
    area: 'Area',
    facts: 'Facts',
    exams: 'Exams',
    other: 'Other topics',
    emptyTitle: 'Nothing to show yet',
    emptyText: 'Create a pupil and teach it a topic. What you taught shows up here.',
    create: 'Create a pupil',
    badgeDid: (did: string, reward: string) => `${did}. Released: ${reward}.`,
    badgeHow: (how: string, reward: string) => `${how}. Releases: ${reward}.`,
    badges: 'Badges',
    badgesLine: (points: number, earned: number, all: number) =>
      `${points} ${points === 1 ? 'point' : 'points'} · ${earned} of ${all} badges. Each one releases an accessory, which you put on a pupil in “…” › Accessories.`,
    earned: 'Earned',
    toEarn: 'To earn',
    achievements: 'Achievements',
    achievementsCount: (earned: number, all: number) => `${earned} of ${all} achievements`,
    noAchievement: 'No achievements yet',
    noAchievementText: 'The first one comes when you teach a pupil its first fact.',
  },
}

const FIGURES: StationeryName[] = ['cards', 'pencil', 'ruler', 'eraser', 'pencil', 'cards']
const SHOWN = 3

/** The user's title on the ladder of the four, what the next one takes, and, before a pupil of their own, the one call to teach. */
function Hero({ pupils, started }: { pupils: PupilRecord[]; started: boolean }) {
  const locale = useLocale()
  const t = useText(TEXT)
  const { at, title, next } = titleFor(pupils, locale)
  const named = TITLES.map((x) => (locale === 'pt' ? x : x.en))
  return (
    <section className={styles.hero}>
      <Stationery name="steps" size={64} />
      <div className={styles.heroText}>
        <span className={styles.eyebrow}>{started ? t.yourTitle : t.firstTitle}</span>
        <h2>{title.name}</h2>
        <p>{!started ? title.goal : next ? `${t.next(next.name)} ${next.goal}` : t.top}</p>
      </div>
      <ol className={styles.ladder}>
        {named.map((x, i) => (
          <li key={x.name} data-on={(started && i <= at) || undefined} aria-current={started && i === at ? 'step' : undefined}>
            {x.name}
          </li>
        ))}
      </ol>
      {!started && (
        <ButtonLink variant="primary" className={styles.teach} href="/app">
          {t.teach}
        </ButtonLink>
      )}
    </section>
  )
}

/** The medals earned, highest tier first, then the next few to earn, nearest first, each with what earns it. */
function Medals({ pupils }: { pupils: PupilRecord[] }) {
  const locale = useLocale()
  const t = useText(TEXT)
  const all = progressOf(pupils, locale)
  const earned = all.filter((a) => a.tier > 0).sort((a, b) => b.tier - a.tier)
  const near = (a: (typeof all)[number]) => (a.next ? a.value / a.next : 0)
  const toEarn = all
    .filter((a) => a.tier === 0)
    .sort((a, b) => near(b) - near(a))
    .slice(0, SHOWN)
  return (
    <Section
      title={t.achievements}
      line={t.achievementsLine(earned.length, all.length)}
      action={
        <ButtonLink variant="quiet" href="/progress/achievements">
          {t.seeAll}
        </ButtonLink>
      }
    >
      <ul className={styles.strip}>
        {[...earned.slice(0, SHOWN * 2), ...toEarn].map((a) => (
          <li key={a.id}>
            <Badge
              id={a.id}
              label={titleOf(a, locale)}
              description={a.tier > 0 ? a.description : (a.ask ?? a.description)}
              tier={a.tier as Tier}
              progress={a.tier === 0 && a.next !== null && a.next > 1 ? { value: Math.min(a.value, a.next), next: a.next } : undefined}
            />
          </li>
        ))}
      </ul>
    </Section>
  )
}

/** The badges earned, then the next of each task to earn: a task's higher level waits for the one below it. */
function BadgeStrip({ pupils }: { pupils: PupilRecord[] }) {
  const badges = useBadges()
  const locale = useLocale()
  const t = useText(TEXT)
  const earned = BADGES.filter((b) => badges.includes(b.id))
  const toEarn = BADGES.filter((b, i) => !badges.includes(b.id) && (!('tier' in b) || b.tier === 'bronze' || badges.includes(BADGES[i - 1].id))).slice(0, SHOWN)
  return (
    <Section
      title={t.badges}
      line={t.badgesShort(personalPoints(pupils), earned.length, BADGES.length)}
      action={
        <ButtonLink variant="quiet" href="/progress/badges">
          {t.seeAll}
        </ButtonLink>
      }
    >
      <ul className={styles.strip}>
        {[...earned.slice(-SHOWN * 2), ...toEarn].map((b) => {
          const text = locale === 'pt' ? b : b.en
          const on = badges.includes(b.id)
          return (
            <li key={b.id} className={styles.badge} data-earned={on || undefined}>
              <b>{text.title}</b>
              {'tier' in b && b.tier && <Pill>{tierName(b.tier, locale)}</Pill>}
              <span className={styles.line}>{on ? text.did : text.how}.</span>
              <span className={styles.reward}>{on ? t.released(text.reward) : t.releases(text.reward)}</span>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

/** The user as a teacher, across their own pupils: the title, the medals and badges, then the counts, with no streak or score of their own. */
function You({ summary, pupils }: { summary: Summary | null; pupils: PupilRecord[] }) {
  const locale = useLocale()
  const t = useText(TEXT)
  return (
    <div className={styles.home}>
      <Hero pupils={pupils} started={summary !== null} />
      {!summary && <p className="muted small">{t.goalLine}</p>}
      <Medals pupils={pupils} />
      <BadgeStrip pupils={pupils} />
      {summary && <Counts summary={summary} locale={locale} />}
    </div>
  )
}

function Counts({ summary, locale }: { summary: Summary; locale: Locale }) {
  const t = useText(TEXT)
  const { totals, teaching, learned, days } = summary
  const values = [totals.facts, totals.topics, totals.exams, totals.doubts, teaching.corrected, learned]
  const tiles = t.tiles.map(([one, many, line], i) => [values[i], one, many, line, FIGURES[i]] as const)
  const inStrip = days.weeks.flat().filter((d) => d.taught)

  return (
    <>
      <div className={styles.two}>
        <Card title={t.answeredTitle} line={t.answeredLine}>
          {teaching.asked ? (
            <>
              <div className={styles.figured}>
                <p className={styles.big}>
                  <b>{teaching.answered}</b>
                  {t.of}
                  {teaching.asked}
                </p>
                <Stationery name="ruler" size={56} />
              </div>
              <span className={styles.bar} style={{ '--score': teaching.answered / teaching.asked } as CSSProperties} />
            </>
          ) : (
            <p className={styles.big}>{t.noneYet}</p>
          )}
        </Card>

        <Card title={t.daysTitle} line={t.daysLine}>
          <p className={styles.big}>
            <b>{days.taught}</b> {t.days(days.taught)}
          </p>
          <div className={styles.days} aria-hidden="true">
            {t.weekdays.map((w, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two weekdays share a letter, and the order never changes
              <span key={i} className={styles.weekday}>
                {w}
              </span>
            ))}
            {days.weeks.flat().map((d) => (
              <i key={d.day} data-taught={d.taught || undefined} data-later={d.later || undefined} />
            ))}
          </div>
          <p className="muted small">{t.weeks}</p>
          <ul className="visually-hidden">
            {inStrip.length ? inStrip.map((d) => <li key={d.day}>{t.lessonOn(dayName(d.day, locale))}</li>) : <li>{t.noLesson}</li>}
          </ul>
          {days.undated && <p className="muted small">{t.undated}</p>}
        </Card>
      </div>

      <Card title={t.numbers}>
        <dl className={styles.totals}>
          {tiles.map(([value, one, many, line, figure]) => (
            <div key={many}>
              <dt>
                {value === 1 ? one : many}
                <span>{line}</span>
              </dt>
              <dd>{value}</dd>
              <span className={styles.glyph}>
                <Stationery name={figure} size={28} />
              </span>
            </div>
          ))}
        </dl>
      </Card>
      <p className="muted small">{t.counted}</p>
    </>
  )
}

/** How the facts came and the study areas, across every pupil: "Como você ensina" in Progresso. */
function HowYouTeach({ summary }: { summary: Summary }) {
  const locale = useLocale()
  const t = useText(TEXT)
  const { teaching, areas } = summary
  return (
    <Section title={t.howTitle} line={t.howLine}>
      <div className={styles.two}>
        <Card title={t.howCard}>
          <ul className={styles.how}>
            {ORIGINS.map((how) => (
              <li key={how}>
                <OriginMark how={how} label />
                <span className={styles.bar} style={{ '--score': teaching.facts ? teaching.how[how] / teaching.facts : 0 } as CSSProperties} />
                <b>{teaching.how[how]}</b>
              </li>
            ))}
          </ul>
        </Card>

        {areas && (
          <Card title={t.byArea} line={t.byAreaLine}>
            <table className={styles.areas}>
              <thead>
                <tr>
                  <th scope="col">{t.area}</th>
                  <th scope="col">{t.facts}</th>
                  <th scope="col">{t.exams}</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((row) => {
                  const area = AREAS.find((a) => a.value === row.area)
                  return (
                    <tr key={row.area ?? 'other'}>
                      <th scope="row">{area ? (locale === 'pt' ? area.label : area.en) : t.other}</th>
                      <td>{row.facts}</td>
                      <td>{row.exams}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </Section>
  )
}

function None() {
  const t = useText(TEXT)
  return (
    <Empty
      icon={<Icon name="progress" />}
      title={t.emptyTitle}
      text={t.emptyText}
      action={
        <ButtonLink variant="primary" href="/app">
          {t.create}
        </ButtonLink>
      }
    />
  )
}

/** "Visão geral" in Progresso: the user as a teacher, from their own pupils in this browser; before one, the first goals. */
export function Overview() {
  const [pupils] = usePupils()
  const [preferences] = usePreferences()
  if (!pupils) return null
  const own = personalPupils(pupils)
  return <You summary={own.length ? summarise(own, preferences.areas) : null} pupils={own} />
}

/** "Como você ensina" in Progresso: how the facts came to the notebooks, and the study areas. */
export function Teaching() {
  const [pupils] = usePupils()
  const [preferences] = usePreferences()
  if (!pupils) return null
  if (!pupils.length) return <None />
  return <HowYouTeach summary={summarise(personalPupils(pupils), preferences.areas)} />
}

/** "Conquistas" of Progresso: every achievement as a badge, with what is left for the next tier. */
/** The badges: each one the user earned and the item it released for every pupil, then the ones still to earn and what earns them. */
export function Badges() {
  const badges = useBadges()
  const [pupils] = usePupils()
  const locale = useLocale()
  const t = useText(TEXT)
  const points = personalPoints(pupils ?? [])
  const row = (b: (typeof BADGES)[number], earned: boolean) => {
    const text = locale === 'pt' ? b : b.en
    return (
      <ListRow
        key={b.id}
        title={text.title}
        line={earned ? t.badgeDid(text.did, text.reward) : t.badgeHow(text.how, text.reward)}
        trailing={'tier' in b && b.tier ? <Pill>{tierName(b.tier, locale)}</Pill> : undefined}
      />
    )
  }
  return (
    <Section title={t.badges} line={t.badgesLine(points, badges.length, BADGES.length)}>
      {badges.length > 0 && <List label={t.earned}>{BADGES.filter((b) => badges.includes(b.id)).map((b) => row(b, true))}</List>}
      <List label={t.toEarn}>{BADGES.filter((b) => !badges.includes(b.id)).map((b) => row(b, false))}</List>
    </Section>
  )
}

export function Achievements() {
  const [pupils] = usePupils()
  const locale = useLocale()
  const t = useText(TEXT)
  if (!pupils) return null
  const achievements = progressOf(pupils, locale)
  return (
    <AchievementsPanel
      heading={t.achievements}
      count={t.achievementsCount(achievements.filter((a) => a.tier > 0).length, achievements.length)}
      badges={achievements.map((a) => ({
        id: a.id,
        label: titleOf(a, locale),
        description: a.ask ?? a.description,
        tier: a.tier as Tier,
        progress: a.next !== null && a.next > 1 ? { value: Math.min(a.value, a.next), next: a.next } : undefined,
      }))}
      empty={{ title: t.noAchievement, text: t.noAchievementText }}
    />
  )
}
