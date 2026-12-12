import { type QuestionStatus, summarise } from '@pupilo/components/insights/summary'
import { linesFor } from '@pupilo/lib/core/lines'
import { usedFacts } from '@pupilo/lib/doubts'
import { knowledgeMap } from '@pupilo/lib/map'
import { type PupilRecord, QUESTIONS, teachAgain } from '@pupilo/lib/pupils'
import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { type ReactNode, useState } from 'react'
import { Linking, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { useLocale, useText } from '@/i18n'
import { FactMap } from '@/notebook/FactMap'
import { usePupils } from '@/store'
import { useTokens } from '@/theme/useTokens'
import { Button } from '@/ui/Button'
import { Choice } from '@/ui/Choice'

const GROUPS: QuestionStatus[] = ['known', 'learned', 'rejected', 'open']

const TEXT = {
  pt: {
    title: 'Caderno',
    tabs: 'Seções do caderno',
    facts: 'Fatos',
    noFacts: 'Ainda em branco. Cada frase que você ensinar entra aqui, com um número.',
    guesses: 'Palpites',
    noGuesses: (name: string) => `Nenhum ainda. Eles aparecem quando ${name} tira uma conclusão dos seus fatos e você confirma.`,
    guess: (text: string) => `Acho que ${text}.`,
    sources: 'Fontes',
    noSources: 'Nenhuma. As fontes que você guardar numa busca aparecem aqui.',
    exams: 'Provas',
    map: 'Mapa',
    mapLine: 'Dois fatos se ligam quando usam uma mesma palavra que você ensinou.',
    none: 'Ainda sem prova.',
    noneLine: (name: string) => `Na prova, os especialistas fazem 6 perguntas e ${name} responde só com o que está no caderno.`,
    rounds: 'Rodadas',
    roundsLine: 'Repetir uma rodada não conta para o nível.',
    round: (round: number | null | undefined, review: boolean | undefined, i: number) =>
      round ? (review ? `Repetição da rodada ${round}` : `Rodada ${round}`) : `Prova ${i + 1}`,
    score: (score: number) => `${score} de ${QUESTIONS}`,
    predicted: (n: number) => `sua previsão: ${n}`,
    doubts: 'Dúvidas abertas',
    noDoubts: 'Nenhuma dúvida aberta. Uma rodada nova traz 6 perguntas diferentes sobre o mesmo assunto.',
    groups: { known: 'Já sabe', learned: 'Aprendeu depois', rejected: 'Resposta não aceita', open: 'Dúvidas abertas' } as Record<QuestionStatus, string>,
    again: 'Ensinar de novo do zero',
    againLine: 'Cria outro pupilo do mesmo assunto, com o caderno em branco e a mesma prova, para você comparar as notas.',
  },
  en: {
    title: 'Notebook',
    tabs: 'Notebook sections',
    facts: 'Facts',
    noFacts: 'Still blank. Each sentence you teach goes here, with a number.',
    guesses: 'Guesses',
    noGuesses: (name: string) => `None yet. They show up when ${name} draws a conclusion from your facts and you confirm it.`,
    guess: (text: string) => `I think ${text}.`,
    sources: 'Sources',
    noSources: 'None. The sources you save from a search show up here.',
    exams: 'Exams',
    map: 'Map',
    mapLine: 'Two facts are linked when they use the same word you taught.',
    none: 'No exam yet.',
    noneLine: (name: string) => `In the exam, the experts ask 6 questions and ${name} answers only with what is in the notebook.`,
    rounds: 'Rounds',
    roundsLine: "Repeating a round doesn't count toward the level.",
    round: (round: number | null | undefined, review: boolean | undefined, i: number) =>
      round ? (review ? `Review of round ${round}` : `Round ${round}`) : `Exam ${i + 1}`,
    score: (score: number) => `${score} of ${QUESTIONS}`,
    predicted: (n: number) => `your guess: ${n}`,
    doubts: 'Open questions',
    noDoubts: 'No open questions. A new round brings 6 different questions on the same topic.',
    groups: { known: 'Already knows', learned: 'Learned later', rejected: 'Answer not accepted', open: 'Open questions' } as Record<QuestionStatus, string>,
    again: 'Teach again from scratch',
    againLine: 'Makes another pupil on the same topic, with a blank notebook and the same exam, so you can compare the scores.',
  },
}

type Tab = 'facts' | 'exams' | 'map'

/** The notebook of one pupil, the web's notebook panel: its facts, guesses and sources; its exams; its map. */
export default function Notebook() {
  const t = useTokens()
  const text = useText(TEXT)
  const { id } = useLocalSearchParams<{ id: string }>()
  const [pupils] = usePupils()
  const pupil = pupils.find((p) => p.id === id)
  const [tab, setTab] = useState<Tab>('facts')
  if (!pupil) return null
  return (
    <ScrollView contentContainerStyle={{ padding: t.pageGutter, gap: t.space5 }}>
      <Stack.Screen options={{ title: text.title }} />
      <Choice
        label={text.tabs}
        value={tab}
        options={[
          { value: 'facts', label: text.facts },
          { value: 'exams', label: text.exams },
          { value: 'map', label: text.map },
        ]}
        onChange={setTab}
      />
      {tab === 'facts' ? <Facts pupil={pupil} /> : tab === 'exams' ? <Exams pupil={pupil} /> : <MapTab pupil={pupil} />}
    </ScrollView>
  )
}

function Section({ title, line, children }: { title: string; line?: string; children: ReactNode }) {
  const t = useTokens()
  return (
    <View style={{ gap: t.space3 }}>
      <Text accessibilityRole="header" style={{ color: t.ink, fontSize: t.textLg, fontWeight: t.weightSemibold, letterSpacing: -0.25 }}>
        {title}
      </Text>
      {line && <Text style={{ color: t.muted, fontSize: t.textXs }}>{line}</Text>}
      {children}
    </View>
  )
}

function Muted({ children }: { children: string }) {
  const t = useTokens()
  return <Text style={{ color: t.muted, fontSize: t.textMd }}>{children}</Text>
}

/** A numbered list: the number small and muted in its own column. */
function Lines({ items }: { items: { n: number; text: string; note?: string }[] }) {
  const t = useTokens()
  return (
    <View style={{ gap: t.space3 }}>
      {items.map((item) => (
        <View key={item.n} style={{ flexDirection: 'row', gap: t.space3 }}>
          <Text style={{ width: 24, color: t.muted, fontSize: t.textXs, lineHeight: 24, textAlign: 'right' }}>{item.n}</Text>
          <Text selectable style={{ flex: 1, color: t.ink, fontSize: t.textMd, lineHeight: 24 }}>
            {item.text}
            {item.note ? <Text style={{ color: t.muted, fontSize: t.textXs }}> {item.note}</Text> : null}
          </Text>
        </View>
      ))}
    </View>
  )
}

function Facts({ pupil }: { pupil: PupilRecord }) {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const facts = pupil.notebook.filter((f) => !f.from)
  const guesses = pupil.notebook.filter((f) => f.from)
  const sources = pupil.sources ?? []
  return (
    <>
      <Section title={text.facts}>{facts.length ? <Lines items={facts} /> : <Muted>{text.noFacts}</Muted>}</Section>
      <Section title={text.guesses}>
        {guesses.length ? (
          <Lines items={guesses.map((g) => ({ n: g.n, text: text.guess(g.text), note: linesFor(locale).because(g.from ?? []) }))} />
        ) : (
          <Muted>{text.noGuesses(pupil.name)}</Muted>
        )}
      </Section>
      <Section title={text.sources}>
        {sources.length ? (
          sources.map((s) => (
            <Text
              key={s.url}
              accessibilityRole="link"
              onPress={() => Linking.openURL(s.url)}
              style={{ color: t.ink, fontSize: t.textMd, textDecorationLine: 'underline' }}
            >
              {s.title}
            </Text>
          ))
        ) : (
          <Muted>{text.noSources}</Muted>
        )}
      </Section>
    </>
  )
}

/** The exams, from what the record keeps: questions only, never an answer, an alternative or a criterion. */
function Exams({ pupil }: { pupil: PupilRecord }) {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const router = useRouter()
  const [, update] = usePupils()
  const insight = summarise([pupil]).pupils[0]
  const again = () => {
    const sibling = teachAgain(pupil, randomUUID())
    if (!sibling) return
    update((all) => [...all, sibling])
    router.replace(`/pupils/${sibling.id}`)
  }
  if (!insight.history.length)
    return (
      <Section title={text.none}>
        <Muted>{text.noneLine(pupil.name)}</Muted>
      </Section>
    )
  return (
    <>
      <Section title={text.rounds} line={text.roundsLine}>
        {insight.history.map(({ round, score, review, predicted }, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the exams never reorder
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space3 }}>
            <Text style={{ flex: 1, color: t.ink, fontSize: t.textMd }}>{text.round(round, review, i)}</Text>
            <View style={{ width: 80, height: 8, borderRadius: 4, backgroundColor: t.subtle }}>
              <View style={{ width: `${(score / QUESTIONS) * 100}%`, height: 8, borderRadius: 4, backgroundColor: t.sectionExam }} />
            </View>
            <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{text.score(score)}</Text>
            {predicted !== undefined && <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.predicted(predicted)}</Text>}
          </View>
        ))}
      </Section>
      <Section title={text.doubts}>
        {pupil.doubts.length ? (
          pupil.doubts.map((q) => {
            const asked = pupil.failed?.find((f) => f.question === q)
            return (
              <View key={q} style={{ gap: t.space1 }}>
                <Text style={{ color: t.ink, fontSize: t.textMd }}>{q}</Text>
                {asked && <Text style={{ color: t.muted, fontSize: t.textXs }}>{usedFacts(asked.marked, pupil.notebook, locale)}</Text>}
              </View>
            )
          })
        ) : (
          <Muted>{text.noDoubts}</Muted>
        )}
      </Section>
      {GROUPS.filter((status) => insight.questions[status].length).map((status) => (
        <Section key={status} title={text.groups[status]}>
          {insight.questions[status].map((q) => (
            <Text key={q} style={{ color: t.ink, fontSize: t.textMd }}>
              {q}
            </Text>
          ))}
        </Section>
      ))}
      {teachAgain(pupil, '') && (
        <Section title={text.again} line={text.againLine}>
          <Button label={text.again} onPress={again} />
        </Section>
      )}
    </>
  )
}

function MapTab({ pupil }: { pupil: PupilRecord }) {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const { width } = useWindowDimensions()
  return (
    <Section title={text.map} line={text.mapLine}>
      <FactMap map={knowledgeMap(pupil.notebook, pupil.doubts, locale)} size={Math.min(width - 2 * t.pageGutter, 480)} />
    </Section>
  )
}
