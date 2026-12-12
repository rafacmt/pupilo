import type { Fact } from '@pupilo/lib/core/notebook'
import { firstLesson } from '@pupilo/lib/firstRun'
import { originOf } from '@pupilo/lib/origin'
import { COLORS, KNOWN, type PupilRecord, suggestedTopics } from '@pupilo/lib/pupils'
import { randomUUID } from 'expo-crypto'
import { Stack, useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { post } from '@/api'
import { haptic } from '@/haptics'
import { useLocale, useText } from '@/i18n'
import { type Draft, NAME_MAX, pupilFrom, TOPIC_MAX, teamWrites, topicProblem } from '@/onboarding/create'
import { DrawnPupil, LivePupil, useCharacter } from '@/pupil/DrawnPupil'
import { usePreferences, usePupils } from '@/store'
import type { Tokens } from '@/theme/tokens'
import { useTokens } from '@/theme/useTokens'
import { Button } from '@/ui/Button'
import { Choice } from '@/ui/Choice'

const TEXT = {
  pt: {
    title: 'Novo pupilo',
    askName: 'Oi! Acabei de abrir os olhos e ainda não tenho nome. Como você quer me chamar?',
    pupilName: 'Nome do pupilo',
    namePlaceholder: 'Um nome curto',
    color: 'Cor',
    askTopic: (name: string) => `Prazer, eu sou ${name}. O que você vai me ensinar?`,
    topic: 'Assunto',
    topicPlaceholder: 'Um assunto que você estuda',
    topicHint: 'Escolha algo que caiba em uma conversa. Um capítulo funciona melhor do que uma matéria inteira.',
    refused: 'Escolha outro assunto para o seu pupilo.',
    teamExam: 'Na 1ª rodada, a prova é igual para todo mundo: 6 perguntas escritas pela equipe do Pupilo. Depois, as perguntas são escritas por IA.',
    modelExam: 'As perguntas deste assunto são escritas por IA na hora e mudam de uma pessoa para outra.',
    known: (subject: string) => `Quanto você já sabe sobre ${subject}? (opcional)`,
    askFact: (subject: string) => `Me conta a primeira coisa sobre ${subject}.`,
    firstFact: (name: string) => `O que ${name} vai aprender primeiro`,
    factHint: 'Com as suas palavras. Uma frase basta.',
    lost: 'Hmm, não entendi. Pode explicar de outro jeito?',
    failed: 'Não deu para anotar agora. O seu texto continua aqui.',
    noting: 'Anotando…',
    next: 'Continuar',
    back: 'Voltar',
    teach: 'Ensinar',
    skip: 'Começar com o caderno em branco',
    notebook: (name: string) => `Caderno de ${name} · Fatos`,
    examiners: (name: string) => `Três especialistas vão testar ${name}.`,
    examinersHint: 'Ele responde só com o que está no caderno. O que ele não souber volta para você como dúvida.',
    keepGoing: 'Continuar a aula',
    step: (at: number) => `Passo ${at} de 4`,
  },
  en: {
    title: 'New pupil',
    askName: "Hi! I just opened my eyes and I don't have a name yet. What do you want to call me?",
    pupilName: "Pupil's name",
    namePlaceholder: 'A short name',
    color: 'Color',
    askTopic: (name: string) => `Nice to meet you, I'm ${name}. What are you going to teach me?`,
    topic: 'Topic',
    topicPlaceholder: 'A topic you are studying',
    topicHint: 'Choose something that fits in one conversation. A chapter works better than a whole subject.',
    refused: 'Choose another topic for your pupil.',
    teamExam: 'In round 1, the exam is the same for everyone: 6 questions written by the Pupilo team. After that, the questions are written by AI.',
    modelExam: 'The questions on this topic are written by AI on the spot and change from one person to the next.',
    known: (subject: string) => `How much do you already know about ${subject}? (optional)`,
    askFact: (subject: string) => `Tell me the first thing about ${subject}.`,
    firstFact: (name: string) => `What ${name} will learn first`,
    factHint: 'In your own words. One sentence is enough.',
    lost: "Hmm, I didn't get that. Can you explain it another way?",
    failed: "Couldn't take notes right now. Your text is still here.",
    noting: 'Taking notes…',
    next: 'Continue',
    back: 'Back',
    teach: 'Teach',
    skip: 'Start with a blank notebook',
    notebook: (name: string) => `${name}'s notebook · Facts`,
    examiners: (name: string) => `Three experts will test ${name}.`,
    examinersHint: "It answers only with what is in the notebook. Whatever it doesn't know comes back to you as a question.",
    keepGoing: 'Continue the lesson',
    step: (at: number) => `Step ${at} of 4`,
  },
}

type Step = 'name' | 'topic' | 'fact' | 'noted'
const STEPS: Step[] = ['name', 'topic', 'fact', 'noted']
const PASTE_MIN_JUMP = 20

/**
 * A new pupil, step by step, as the web's first run and "Novo pupilo" together: its name and colour, its topic, the
 * first fact taught in the user's own words, then its notebook with that fact. The pupil is saved when the fact is
 * noted, or blank if the user skips the fact.
 */
export default function Create() {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const router = useRouter()
  const [preferences] = usePreferences()
  const [, update] = usePupils()
  const character = useCharacter()
  const [step, setStep] = useState<Step>('name')
  const [draft, setDraft] = useState<Draft>({ name: '', topic: '', color: COLORS[0].name, known: null })
  const [fact, setFact] = useState('')
  const pasted = useRef(0)
  const [noting, setNoting] = useState(false)
  const [problem, setProblem] = useState<'lost' | 'failed' | null>(null)
  const [saved, setSaved] = useState<PupilRecord | null>(null)
  const preview = saved ?? pupilFrom(draft, 'preview')
  const at = STEPS.indexOf(step)
  const topicIssue = topicProblem(draft.topic)
  const go = (next: Step) => {
    haptic()
    setStep(next)
    character.play(['question.asked'])
  }
  const save = (pupil: PupilRecord) => {
    update((all) => [...all, pupil])
    setSaved(pupil)
  }

  async function teach() {
    const message = fact.trim().replace(/\s+/g, ' ')
    if (!message || noting) return
    setNoting(true)
    setProblem(null)
    character.play(['turn.waiting'])
    try {
      const { notebook } = await post<{ notebook: Fact[] }>('notes', { topic: draft.topic.trim(), text: message }, locale)
      if (!notebook.length) {
        setProblem('lost')
        character.play(['message.unclear'])
        return
      }
      save(firstLesson(pupilFrom(draft, randomUUID()), message, notebook, originOf(Math.min(pasted.current, message.length), false), undefined, locale))
      character.play(['fact.added'])
      haptic('success')
      setStep('noted')
    } catch {
      setProblem('failed')
      character.play(['request.failed', 'rest'])
    } finally {
      setNoting(false)
    }
  }

  const open = (pupil: PupilRecord) => router.replace(`/pupils/${pupil.id}`)
  const said =
    step === 'name'
      ? text.askName
      : step === 'topic'
        ? text.askTopic(draft.name.trim())
        : step === 'fact'
          ? problem === 'lost'
            ? text.lost
            : text.askFact(draft.topic.trim())
          : null

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: text.title }} />
      <ScrollView contentContainerStyle={{ padding: t.pageGutter, gap: t.space5 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.step(at + 1)}</Text>
        <View style={{ alignItems: 'center', gap: t.space3 }}>
          {step === 'noted' ? <DrawnPupil pupil={preview} width={96} /> : <LivePupil pupil={preview} width={96} character={character} />}
          {said && <Text style={{ color: t.ink, fontSize: t.textLg, textAlign: 'center' }}>{said}</Text>}
        </View>

        {step === 'name' && (
          <>
            <Field
              label={text.pupilName}
              value={draft.name}
              max={NAME_MAX}
              placeholder={text.namePlaceholder}
              onChange={(name) => setDraft({ ...draft, name })}
            />
            <View style={{ gap: t.space2 }}>
              <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{text.color}</Text>
              <View style={{ flexDirection: 'row', gap: t.space2 }} accessibilityRole="radiogroup">
                {COLORS.map((c) => (
                  <Pressable
                    key={c.name}
                    accessibilityRole="radio"
                    accessibilityLabel={locale === 'pt' ? c.label : c.en}
                    accessibilityState={{ checked: draft.color === c.name }}
                    onPress={() => {
                      haptic('selection')
                      setDraft({ ...draft, color: c.name })
                    }}
                    style={{
                      width: t.control,
                      height: t.control,
                      borderRadius: t.control / 2,
                      backgroundColor: t[`pupil${c.name[0].toUpperCase()}${c.name.slice(1)}` as keyof Tokens] as string,
                      borderWidth: draft.color === c.name ? 3 : 0,
                      borderColor: t.ink,
                    }}
                  />
                ))}
              </View>
            </View>
            <Button kind="primary" label={text.next} disabled={!draft.name.trim()} onPress={() => go('topic')} />
          </>
        )}

        {step === 'topic' && (
          <>
            <Field
              label={text.topic}
              value={draft.topic}
              max={TOPIC_MAX}
              placeholder={text.topicPlaceholder}
              hint={text.topicHint}
              onChange={(topic) => setDraft({ ...draft, topic })}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space2 }}>
              {suggestedTopics(preferences.areas, locale).map((topic) => (
                <Button key={topic} label={topic} selected={draft.topic === topic} onPress={() => setDraft({ ...draft, topic })} />
              ))}
            </View>
            {topicIssue === 'refused' ? (
              <Text style={{ color: t.danger, fontSize: t.textXs }}>{text.refused}</Text>
            ) : (
              !topicIssue && <Text style={{ color: t.muted, fontSize: t.textXs }}>{teamWrites(draft.topic) ? text.teamExam : text.modelExam}</Text>
            )}
            {!topicIssue && (
              <Choice
                label={text.known(draft.topic.trim())}
                value={draft.known ?? ''}
                options={KNOWN.map((k) => ({ value: k.value, label: locale === 'pt' ? k.label : k.en }))}
                onChange={(known) => setDraft({ ...draft, known: known || null })}
              />
            )}
            <View style={{ flexDirection: 'row', gap: t.space2 }}>
              <Button kind="ghost" label={text.back} onPress={() => setStep('name')} />
              <View style={{ flex: 1 }}>
                <Button kind="primary" label={text.next} disabled={topicIssue !== null} onPress={() => go('fact')} />
              </View>
            </View>
          </>
        )}

        {step === 'fact' && (
          <>
            <Field
              label={text.firstFact(draft.name.trim())}
              value={fact}
              max={500}
              hint={text.factHint}
              multiline
              editable={!noting}
              onChange={(next) => {
                const jump = next.length - fact.length
                if (jump >= PASTE_MIN_JUMP) pasted.current += jump
                if (!next) pasted.current = 0
                setFact(next)
              }}
            />
            {problem === 'failed' && <Text style={{ color: t.danger, fontSize: t.textXs }}>{text.failed}</Text>}
            <Button kind="primary" label={noting ? text.noting : text.teach} disabled={noting || !fact.trim()} onPress={teach} />
            <View style={{ flexDirection: 'row', gap: t.space2 }}>
              <Button kind="ghost" label={text.back} onPress={() => setStep('topic')} disabled={noting} />
              <Button
                kind="ghost"
                label={text.skip}
                disabled={noting}
                onPress={() => {
                  const blank = pupilFrom(draft, randomUUID())
                  update((all) => [...all, blank])
                  open(blank)
                }}
              />
            </View>
          </>
        )}

        {step === 'noted' && saved && (
          <>
            <View style={{ padding: t.space4, gap: t.space3, borderRadius: t.radiusLg, backgroundColor: t.subtle }}>
              <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.notebook(saved.name)}</Text>
              {saved.notebook.map((f) => (
                <View key={f.n} style={{ flexDirection: 'row', gap: t.space3 }}>
                  <Text style={{ color: t.muted, fontSize: t.textXs, lineHeight: 24 }}>{f.n}</Text>
                  <Text style={{ flex: 1, color: t.ink, fontSize: t.textMd, lineHeight: 24 }}>{f.text}</Text>
                </View>
              ))}
            </View>
            <Text style={{ color: t.ink, fontSize: t.textLg, fontWeight: t.weightSemibold, letterSpacing: -0.25 }}>{text.examiners(saved.name)}</Text>
            <Text style={{ color: t.muted, fontSize: t.textMd }}>{text.examinersHint}</Text>
            <Button kind="primary" label={text.keepGoing} onPress={() => open(saved)} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function Field(props: {
  label: string
  value: string
  max: number
  placeholder?: string
  hint?: string
  multiline?: boolean
  editable?: boolean
  onChange: (value: string) => void
}) {
  const t = useTokens()
  return (
    <View style={{ gap: t.space2 }}>
      <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        maxLength={props.max}
        placeholder={props.placeholder}
        placeholderTextColor={t.disabled}
        accessibilityLabel={props.label}
        accessibilityHint={props.hint}
        multiline={props.multiline}
        editable={props.editable}
        style={{
          minHeight: props.multiline ? 96 : t.control,
          padding: t.space3,
          borderRadius: t.radiusMd,
          borderWidth: 1,
          borderColor: t.border,
          backgroundColor: t.surface,
          color: t.ink,
          fontSize: t.textMd,
          textAlignVertical: props.multiline ? 'top' : 'center',
        }}
      />
      {props.hint && <Text style={{ color: t.muted, fontSize: t.textXs }}>{props.hint}</Text>}
    </View>
  )
}
