import { summarise } from '@pupilo/components/insights/summary'
import { progressOf, titleOf } from '@pupilo/lib/achievements'
import { ACHIEVEMENTS, badgesOf } from '@pupilo/lib/badges'
import { personalPupils } from '@pupilo/lib/examples'
import { LEVELS, levelOf, TITLES, titleFor } from '@pupilo/lib/levels'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { useLocale, useText } from '@/i18n'
import { Page } from '@/shell/Page'
import { usePupils } from '@/store'
import { useTokens } from '@/theme/useTokens'

const TEXT = {
  pt: {
    progress: 'Progresso',
    title: 'Seu título',
    next: (goal: string) => `Próximo: ${goal}`,
    top: 'Você chegou ao último título.',
    counts: 'Seus números',
    facts: 'fatos ensinados',
    exams: 'provas feitas',
    doubts: 'dúvidas abertas',
    days: 'dias em que você ensinou',
    learned: 'perguntas aprendidas depois',
    pupils: 'Seus pupilos',
    achievements: 'Conquistas',
    badges: 'Insígnias',
    noBadges: 'Nenhuma ainda. Cada insígnia libera um acessório para os pupilos.',
    of: (value: number, next: number) => `${value} de ${next}`,
    empty: 'Crie um pupilo e ensine o primeiro fato. Os exemplos não contam aqui.',
  },
  en: {
    progress: 'Progress',
    title: 'Your title',
    next: (goal: string) => `Next: ${goal}`,
    top: 'You reached the last title.',
    counts: 'Your numbers',
    facts: 'facts taught',
    exams: 'exams taken',
    doubts: 'open questions',
    days: 'days you taught',
    learned: 'questions learned later',
    pupils: 'Your pupils',
    achievements: 'Achievements',
    badges: 'Badges',
    noBadges: 'None yet. Each badge releases an accessory for the pupils.',
    of: (value: number, next: number) => `${value} of ${next}`,
    empty: "Create a pupil and teach its first fact. The examples don't count here.",
  },
}

/** "Progresso" (/progress on the web), from the user's own pupils only: title, numbers, levels, achievements, badges. */
export default function Progress() {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const [pupils] = usePupils()
  const own = personalPupils(pupils)
  const summary = summarise(own)
  const { at, title, next } = titleFor(pupils, locale)
  const achievements = progressOf(pupils, locale)
  const badges = badgesOf(own)
  const goal = next && (locale === 'pt' ? TITLES[at + 1].goal : TITLES[at + 1].en.goal)
  if (!own.length)
    return (
      <Page title={text.progress}>
        <Text style={{ color: t.muted, fontSize: t.textMd }}>{text.empty}</Text>
      </Page>
    )
  return (
    <Page title={text.progress}>
      <Card title={text.title}>
        <Text style={{ color: t.ink, fontSize: t.textXl, fontWeight: t.weightSemibold, letterSpacing: -0.5 }}>{title.name}</Text>
        <Text style={{ color: t.muted, fontSize: t.textMd }}>{goal ? text.next(goal) : text.top}</Text>
      </Card>
      <Card title={text.counts}>
        {(
          [
            [summary.totals.facts, text.facts],
            [summary.totals.exams, text.exams],
            [summary.totals.doubts, text.doubts],
            [summary.learned, text.learned],
            [summary.days.taught, text.days],
          ] as const
        ).map(([n, label]) => (
          <Text key={label} style={{ color: t.ink, fontSize: t.textMd }}>
            <Text style={{ fontWeight: t.weightSemibold }}>{n}</Text> {label}
          </Text>
        ))}
      </Card>
      <Card title={text.pupils}>
        {own.map((p) => {
          const level = LEVELS[levelOf(p) - 1]
          return (
            <Text key={p.id} style={{ color: t.ink, fontSize: t.textMd }}>
              {p.name} · {locale === 'pt' ? level.name : level.en.name}
            </Text>
          )
        })}
      </Card>
      <Card title={text.achievements}>
        {achievements.map((a) => (
          <View key={a.id} style={{ gap: t.space1, opacity: a.tier ? 1 : 0.64 }}>
            <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{a.tier ? titleOf(a, locale) : a.name}</Text>
            <Text style={{ color: t.muted, fontSize: t.textXs }}>
              {a.ask ?? a.description}
              {a.next !== null && ` · ${text.of(a.value, a.next)}`}
            </Text>
          </View>
        ))}
      </Card>
      <Card title={text.badges}>
        {badges.length ? (
          ACHIEVEMENTS.filter((b) => badges.includes(b.id)).map((b) => (
            <View key={b.id} style={{ gap: t.space1 }}>
              <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{locale === 'pt' ? b.title : b.en.title}</Text>
              <Text style={{ color: t.muted, fontSize: t.textXs }}>{locale === 'pt' ? `${b.did} · ${b.reward}` : `${b.en.did} · ${b.en.reward}`}</Text>
            </View>
          ))
        ) : (
          <Text style={{ color: t.muted, fontSize: t.textMd }}>{text.noBadges}</Text>
        )}
      </Card>
    </Page>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  const t = useTokens()
  return (
    <View style={{ padding: t.space4, gap: t.space3, borderRadius: t.radiusLg, borderWidth: 0.5, borderColor: t.border, backgroundColor: t.surface }}>
      <Text accessibilityRole="header" style={{ color: t.muted, fontSize: t.textXs, fontWeight: t.weightSemibold }}>
        {title}
      </Text>
      {children}
    </View>
  )
}
