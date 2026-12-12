import { layoutOf } from '@pupilo/components/map/layout'
import type { KnowledgeMap } from '@pupilo/lib/map'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Svg, { Line } from 'react-native-svg'
import { useText } from '@/i18n'
import { useTokens } from '@/theme/useTokens'

const list = (numbers: number[], and: string) => numbers.join(', ').replace(/, (\d+)$/, `${and}$1`)

const TEXT = {
  pt: {
    empty: 'O mapa aparece quando você ensinar o primeiro fato.',
    kind: (guess: boolean): string => (guess ? 'Palpite' : 'Fato'),
    open: 'Pergunta em aberto',
    guess: (text: string) => `Acho que ${text}.`,
    came: (from: number[]) => `Veio ${from.length === 1 ? 'do fato' : 'dos fatos'} ${list(from, ' e ')}.`,
    shares: (term: string, numbers: number[]) => `Divide “${term}” com ${numbers.length === 1 ? 'o fato' : 'os fatos'} ${list(numbers, ' e ')}.`,
    summary: (facts: number, links: number) =>
      `${facts} ${facts === 1 ? 'fato' : 'fatos'} · ${links} ${links === 1 ? 'ligação' : 'ligações'}. Toque em um número para ler.`,
  },
  en: {
    empty: 'The map shows up when you teach the first fact.',
    kind: (guess: boolean) => (guess ? 'Guess' : 'Fact'),
    open: 'Open question',
    guess: (text: string) => `I think ${text}.`,
    came: (from: number[]) => `Came from ${from.length === 1 ? 'fact' : 'facts'} ${list(from, ' and ')}.`,
    shares: (term: string, numbers: number[]) => `Shares “${term}” with ${numbers.length === 1 ? 'fact' : 'facts'} ${list(numbers, ' and ')}.`,
    summary: (facts: number, links: number) =>
      `${facts} ${facts === 1 ? 'fact' : 'facts'} · ${links} ${links === 1 ? 'link' : 'links'}. Tap a number to read it.`,
  },
}

const NODE = 32

/**
 * The notebook drawn as a map, as components/map/FactMap on the web: each number is a fact, a line joins two facts
 * that share a taught term, or a guess and its facts. Open exam questions sit on the rim with no line, which would
 * hint at the answer. Tapping a number shows its text under the map.
 */
export function FactMap({ map, size }: { map: KnowledgeMap; size: number }) {
  const t = useTokens()
  const text = useText(TEXT)
  const [selected, select] = useState<number | string | null>(null)
  if (!map.facts.length && !map.open.length) return <Text style={{ color: t.muted, fontSize: t.textMd }}>{text.empty}</Text>
  const { nodes, open } = layoutOf(map)
  const place = new Map(nodes.map((p) => [p.n, p]))
  const at = (x: number, y: number) => ({ left: ((x + 1) / 2) * size - NODE / 2, top: ((y + 1) / 2) * size - NODE / 2 })
  const fact = typeof selected === 'number' ? map.facts.find((f) => f.n === selected) : undefined
  const byTerm = new Map<string, number[]>()
  for (const e of map.edges) {
    if (e.kind !== 'term' || (e.from !== selected && e.to !== selected)) continue
    const term = e.terms.join(', ')
    byTerm.set(term, [...(byTerm.get(term) ?? []), e.from === selected ? e.to : e.from])
  }
  const pick = (key: number | string) => select(selected === key ? null : key)
  const node = (key: number | string, label: string, x: number, y: number, kind: 'taught' | 'guess' | 'open', a11y: string) => (
    <Pressable
      key={String(key)}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ selected: selected === key }}
      onPress={() => pick(key)}
      hitSlop={6}
      style={{
        position: 'absolute',
        ...at(x, y),
        width: NODE,
        height: NODE,
        borderRadius: NODE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: kind === 'taught' ? t.sectionFacts : kind === 'guess' ? t.sectionGuesses : t.sectionDoubts,
        borderWidth: selected === key ? 2 : 0,
        borderColor: t.ink,
      }}
    >
      <Text style={{ color: t.onSection, fontSize: t.textXs, fontWeight: t.weightSemibold }}>{label}</Text>
    </Pressable>
  )
  return (
    <View style={{ gap: t.space3 }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} viewBox="-1 -1 2 2">
          {map.edges.map((e) => {
            const a = place.get(e.from)
            const b = place.get(e.to)
            if (!a || !b) return null
            const lit = selected !== null && (e.from === selected || e.to === selected)
            return (
              <Line
                key={`${e.kind}-${e.from}-${e.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={t.ink}
                strokeOpacity={lit ? 0.7 : selected === null ? 0.24 : 0.08}
                strokeWidth={0.01}
                strokeDasharray={e.kind === 'guess' ? '0.03 0.03' : undefined}
              />
            )
          })}
        </Svg>
        {nodes.map((p) => {
          const entry = map.facts.find((f) => f.n === p.n)
          return node(p.n, String(p.n), p.x, p.y, p.kind, `${text.kind(p.kind === 'guess')} ${p.n}: ${entry?.text ?? ''}`)
        })}
        {open.map((q) => node(q.text, '?', q.x, q.y, 'open', `${text.open}: ${q.text}`))}
      </View>
      <View accessibilityLiveRegion="polite" style={{ gap: t.space1 }}>
        {fact ? (
          <>
            <Text style={{ color: t.muted, fontSize: t.textXs }}>
              {text.kind(Boolean(fact.from))} {fact.n}
            </Text>
            <Text style={{ color: t.ink, fontSize: t.textMd }}>{fact.from ? text.guess(fact.text) : fact.text}</Text>
            {fact.from && <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.came(fact.from)}</Text>}
            {[...byTerm].map(([term, numbers]) => (
              <Text key={term} style={{ color: t.muted, fontSize: t.textXs }}>
                {text.shares(term, numbers)}
              </Text>
            ))}
          </>
        ) : typeof selected === 'string' ? (
          <>
            <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.open}</Text>
            <Text style={{ color: t.ink, fontSize: t.textMd }}>{selected}</Text>
          </>
        ) : (
          <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.summary(map.facts.filter((f) => !f.from).length, map.edges.length)}</Text>
        )}
      </View>
    </View>
  )
}
