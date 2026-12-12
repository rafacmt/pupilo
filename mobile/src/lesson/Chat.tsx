import { examinerName } from '@pupilo/lib/core/examiners'
import type { ExamQuestion, Message } from '@pupilo/lib/pupils'
import { Text, View } from 'react-native'
import { useLocale, useText } from '@/i18n'
import { useTokens } from '@/theme/useTokens'
import type { LiveQuestion } from './useLesson'

const TEXT = {
  pt: {
    verdicts: { right: 'Certo', wrong: 'Errado', learned: 'Aprendeu depois', none: 'Sem nota' },
    question: (step: number) => `Pergunta ${step} de 6`,
    asks: 'pergunta',
    said: (answer: string) => `Respondeu: “${answer}”`,
    score: (n: number) => `Acertou ${n} de 6`,
    predicted: (n: number) => `Você achou que seriam ${n}.`,
    thinking: 'Pensando…',
  },
  en: {
    verdicts: { right: 'Right', wrong: 'Wrong', learned: 'Learned later', none: 'Not graded' },
    question: (step: number) => `Question ${step} of 6`,
    asks: 'asks',
    said: (answer: string) => `Answered: “${answer}”`,
    score: (n: number) => `Got ${n} of 6 right`,
    predicted: (n: number) => `You thought it would be ${n}.`,
    thinking: 'Thinking…',
  },
}

/** One line of the conversation as stored: a bubble, a noted line, a system line, a graded question or a result. */
export function ChatLine({ message, bubble }: { message: Message; bubble: string }) {
  const t = useTokens()
  const text = useText(TEXT)
  if (message.from === 'me' || message.from === 'pupil') {
    const me = message.from === 'me'
    return (
      <View
        style={{
          alignSelf: me ? 'flex-end' : 'flex-start',
          maxWidth: '85%',
          padding: t.space3,
          borderRadius: t.radiusLg,
          backgroundColor: me ? t.bubbleMe : bubble,
        }}
      >
        <Text selectable style={{ color: me ? t.onBubbleMe : t.onSection, fontSize: t.textMd, lineHeight: 24 }}>
          {message.text}
        </Text>
      </View>
    )
  }
  if (message.from === 'question') return <QuestionCard question={message.question} />
  if (message.from === 'result') {
    const score = message.results.filter(Boolean).length
    return (
      <View style={{ padding: t.space4, borderRadius: t.radiusLg, backgroundColor: t.subtle, gap: t.space2 }}>
        <Text style={{ color: t.ink, fontSize: t.textLg, fontWeight: t.weightSemibold, letterSpacing: -0.25 }}>{text.score(score)}</Text>
        {message.predicted !== undefined && <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.predicted(message.predicted)}</Text>}
        {message.said && <Text style={{ color: t.ink, fontSize: t.textMd }}>{message.said}</Text>}
      </View>
    )
  }
  return <Text style={{ color: t.muted, fontSize: t.textXs, textAlign: 'center', paddingHorizontal: t.space4 }}>{message.text}</Text>
}

/** A graded question: who asked, what, the pupil's answer and its verdict. Never the criterion or a right answer. */
function QuestionCard({ question }: { question: ExamQuestion }) {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const verdict = question.ungraded ? 'none' : question.learned ? 'learned' : question.right ? 'right' : 'wrong'
  const tone = verdict === 'right' || verdict === 'learned' ? t.success : verdict === 'wrong' ? t.danger : t.muted
  return (
    <View style={{ padding: t.space4, borderRadius: t.radiusLg, borderWidth: 1, borderColor: t.border, gap: t.space2 }}>
      <Text style={{ color: t.muted, fontSize: t.textXs }}>
        {examinerName(question.examiner, locale)} {text.asks}
      </Text>
      <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{question.question}</Text>
      <Text style={{ color: t.ink, fontSize: t.textMd }}>{text.said(question.answer)}</Text>
      <Text style={{ color: tone, fontSize: t.textXs, fontWeight: t.weightSemibold }}>{text.verdicts[verdict]}</Text>
    </View>
  )
}

/** The question the exam is asking now, with the trail of what the pupil has done so far. */
export function LiveCard({ live }: { live: LiveQuestion }) {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  return (
    <View style={{ padding: t.space4, borderRadius: t.radiusLg, borderWidth: 1, borderColor: t.border, gap: t.space2 }}>
      <Text style={{ color: t.muted, fontSize: t.textXs }}>
        {text.question(live.step)}
        {live.examiner ? ` · ${examinerName(live.examiner, locale)} ${text.asks}` : ''}
      </Text>
      <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{live.question || text.thinking}</Text>
      {live.trail.map((line) => (
        <Text key={line} style={{ color: t.muted, fontSize: t.textXs }}>
          {line}
        </Text>
      ))}
    </View>
  )
}
