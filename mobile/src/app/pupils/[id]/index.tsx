import { examinerName } from '@pupilo/lib/core/examiners'
import { usedFacts } from '@pupilo/lib/doubts'
import { missionLine, missionOf } from '@pupilo/lib/levels'
import type { ExamQuestion, PupilRecord } from '@pupilo/lib/pupils'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, type ScrollViewInstance, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLocale, useText } from '@/i18n'
import { ChatLine, LiveCard } from '@/lesson/Chat'
import { ExamSheet } from '@/lesson/ExamSheet'
import { PupilMenu } from '@/lesson/PupilMenu'
import { useLesson } from '@/lesson/useLesson'
import { LivePupil, useCharacter } from '@/pupil/DrawnPupil'
import { usePupils } from '@/store'
import { mixOklch } from '@/theme/css'
import type { Tokens } from '@/theme/tokens'
import { useTokens } from '@/theme/useTokens'
import { Button } from '@/ui/Button'
import { Icon } from '@/ui/Icon'

const TEXT = {
  pt: {
    missing: 'Este pupilo não está neste aparelho.',
    teach: (name: string) => `Ensine algo para ${name}…`,
    explainDoubt: 'Explique esta dúvida…',
    hint: 'Ele só aprende o que você explicar.',
    send: 'Enviar',
    test: 'Testar',
    notebook: 'Caderno',
    more: (name: string) => `Mais opções de ${name}`,
    stop: 'Parar',
    doubt: (step: number, total: number) => `Dúvida ${step} de ${total}`,
    asked: 'perguntou',
    said: (answer: string) => `Eu disse: “${answer}”`,
    explain: 'Explicar',
    again: 'Perguntar de novo',
  },
  en: {
    missing: 'This pupil is not on this device.',
    teach: (name: string) => `Teach ${name} something…`,
    explainDoubt: 'Explain this question…',
    hint: 'It only learns what you explain.',
    send: 'Send',
    test: 'Test',
    notebook: 'Notebook',
    more: (name: string) => `More options for ${name}`,
    stop: 'Stop',
    doubt: (step: number, total: number) => `Question ${step} of ${total}`,
    asked: 'asked',
    said: (answer: string) => `I said: “${answer}”`,
    explain: 'Explain',
    again: 'Ask again',
  },
}

// ponytail: a paste is any single change that adds this many characters; dictation and predictive text add less.
const PASTE_MIN_JUMP = 20

/** The open doubts of the last exam: missed questions not learned since, in exam order, as on the web. */
const openDoubts = (pupil: PupilRecord) => (pupil.failed ?? []).filter((q) => !q.learned && pupil.doubts.includes(q.question))

/** The lesson (/pupils/[id] on the web): the pupil, the conversation, the open doubt and the field. */
export default function Lesson() {
  const t = useTokens()
  const text = useText(TEXT)
  const { id } = useLocalSearchParams<{ id: string }>()
  const [pupils] = usePupils()
  const pupil = pupils.find((p) => p.id === id)
  if (!pupil)
    return (
      <View style={{ flex: 1, padding: t.pageGutter }}>
        <Text style={{ color: t.muted, fontSize: t.textMd }}>{text.missing}</Text>
      </View>
    )
  return <Room key={pupil.id} pupil={pupil} />
}

function Room({ pupil }: { pupil: PupilRecord }) {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const insets = useSafeAreaInsets()
  const character = useCharacter()
  const router = useRouter()
  const lesson = useLesson(pupil, character.play)
  const [draft, setDraft] = useState(pupil.unsent?.text ?? '')
  const pasted = useRef(pupil.unsent?.pasted ?? 0)
  const [explaining, setExplaining] = useState(false)
  const [examSheet, setExamSheet] = useState(false)
  const [menu, setMenu] = useState(false)
  const scroll = useRef<ScrollViewInstance>(null)
  const doubts = openDoubts(pupil)
  const open = doubts[0] ?? null
  // --pupil-bubble on the web: a light tint of the pupil's colour with dark ink, in both themes.
  const bubble = mixOklch(t[`pupil${pupil.color[0].toUpperCase()}${pupil.color.slice(1)}` as keyof Tokens] as string, '#ffffff', 0.22)

  async function send() {
    const message = draft
    setDraft('')
    const back = await lesson.send(message, pasted.current, explaining ? open : null)
    pasted.current = back ? pasted.current : 0
    if (back) setDraft(back)
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
      <Stack.Screen
        options={{
          title: pupil.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <Button kind="ghost" label="" icon={<Icon name="more" color={t.ink} />} a11yLabel={text.more(pupil.name)} onPress={() => setMenu(true)} />
              <Button kind="ghost" label={text.notebook} onPress={() => router.push(`/pupils/${pupil.id}/notebook`)} />
              {lesson.busy ? (
                <Button kind="ghost" label={text.stop} onPress={lesson.stop} />
              ) : (
                <Button kind="ghost" label={text.test} onPress={() => setExamSheet(true)} />
              )}
            </View>
          ),
        }}
      />
      <ScrollView
        ref={scroll}
        onContentSizeChange={() => scroll.current?.scrollToEnd()}
        contentContainerStyle={{ padding: t.pageGutter, gap: t.space3 }}
        keyboardDismissMode="interactive"
      >
        <View style={{ alignItems: 'center', gap: t.space2, marginBottom: t.space4 }}>
          <LivePupil pupil={pupil} width={112} character={character} />
          <Text style={{ color: t.muted, fontSize: t.textXs }}>{pupil.topic}</Text>
          <Text style={{ color: t.ink, fontSize: t.textMd, textAlign: 'center' }}>{missionLine(missionOf(pupil), pupil.name, locale)}</Text>
        </View>
        {pupil.chat.map((message, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the stored conversation only grows at the end
          <ChatLine key={i} message={message} bubble={bubble} />
        ))}
        {lesson.live && <LiveCard live={lesson.live} />}
      </ScrollView>
      {open && !lesson.live && (
        <DoubtCard
          question={open}
          step={1}
          total={doubts.length}
          pupil={pupil}
          explaining={explaining}
          onExplain={() => setExplaining(!explaining)}
          onAgain={() => lesson.retry(open)}
          busy={lesson.busy}
        />
      )}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: t.space2,
          padding: t.space3,
          paddingBottom: insets.bottom + t.space3,
          borderTopWidth: 0.5,
          borderColor: t.border,
        }}
      >
        <TextInput
          value={draft}
          onChangeText={(next) => {
            const jump = next.length - draft.length
            if (jump >= PASTE_MIN_JUMP) pasted.current += jump
            if (!next) pasted.current = 0
            setDraft(next)
          }}
          editable={!lesson.live}
          multiline
          placeholder={explaining && open ? text.explainDoubt : text.teach(pupil.name)}
          placeholderTextColor={t.disabled}
          accessibilityHint={text.hint}
          style={{
            flex: 1,
            minHeight: t.control,
            maxHeight: 160,
            paddingHorizontal: t.space4,
            paddingTop: t.space3,
            paddingBottom: t.space3,
            borderRadius: 22,
            backgroundColor: t.subtle,
            color: t.ink,
            fontSize: t.textMd,
          }}
        />
        <Button kind="primary" label={text.send} onPress={send} disabled={lesson.busy || !draft.trim()} />
      </View>
      {menu && <PupilMenu pupil={pupil} onClose={() => setMenu(false)} />}
      {examSheet && <ExamSheet pupil={pupil} onClose={() => setExamSheet(false)} onStart={lesson.exam} />}
    </KeyboardAvoidingView>
  )
}

/** A missed exam question held above the field: what was asked, what the pupil said and the facts it used. */
function DoubtCard(props: {
  question: ExamQuestion
  step: number
  total: number
  pupil: PupilRecord
  explaining: boolean
  busy: boolean
  onExplain: () => void
  onAgain: () => void
}) {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const { question } = props
  return (
    <View style={{ marginHorizontal: t.space3, padding: t.space4, gap: t.space2, borderRadius: t.radiusLg, backgroundColor: t.subtle }}>
      <Text style={{ color: t.muted, fontSize: t.textXs }}>
        {text.doubt(props.step, props.total)} · {examinerName(question.examiner, locale)} {text.asked}
      </Text>
      <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{question.question}</Text>
      <Text style={{ color: t.ink, fontSize: t.textXs }}>{text.said(question.answer)}</Text>
      <Text style={{ color: t.muted, fontSize: t.textXs }}>{usedFacts(question.marked, props.pupil.notebook, locale)}</Text>
      <View style={{ flexDirection: 'row', gap: t.space2 }}>
        <Button label={text.explain} selected={props.explaining} onPress={props.onExplain} />
        {/* Asking again needs the sealed exam, which an example or an imported pupil does not carry. */}
        <Button label={text.again} onPress={props.onAgain} disabled={props.busy || !props.pupil.sealed} />
      </View>
    </View>
  )
}
