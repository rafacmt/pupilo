import type { PupilRecord } from '@pupilo/lib/pupils'
import { useState } from 'react'
import { Modal, Text, View } from 'react-native'
import { useText } from '@/i18n'
import { useTokens } from '@/theme/useTokens'
import { Button } from '@/ui/Button'

const TEXT = {
  pt: {
    start: (round: number) => `Começar a rodada ${round}`,
    repeat: (round: number) => `Repetir a rodada ${round}`,
    repeatLine: 'As mesmas 6 perguntas. Não conta para o nível.',
    predict: (name: string) => `Quantas das 6 perguntas você acha que ${name} vai acertar?`,
    skip: 'Pular',
    cancel: 'Cancelar',
  },
  en: {
    start: (round: number) => `Start round ${round}`,
    repeat: (round: number) => `Repeat round ${round}`,
    repeatLine: "The same 6 questions. Doesn't count toward the level.",
    predict: (name: string) => `How many of the 6 questions do you think ${name} will get right?`,
    skip: 'Skip',
    cancel: 'Cancel',
  },
}

/**
 * Before an exam: after one was taken, whether to start the next round or repeat this one; then the user's guess of
 * the score, which they may skip. `onStart` gets the guess and whether it is a new round.
 */
export function ExamSheet({
  pupil,
  onClose,
  onStart,
}: {
  pupil: PupilRecord
  onClose: () => void
  onStart: (predicted: number | undefined, fresh: boolean) => void
}) {
  const t = useTokens()
  const text = useText(TEXT)
  const round = pupil.round ?? 1
  const taken = Boolean(pupil.invited && pupil.sealed)
  const [fresh, setFresh] = useState<boolean | null>(taken ? null : false)
  const start = (predicted?: number) => {
    onClose()
    onStart(predicted, Boolean(fresh))
  }
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, padding: t.space5, gap: t.space4, backgroundColor: t.page }}>
        {fresh === null ? (
          <>
            <Button kind="primary" label={text.start(round + 1)} onPress={() => setFresh(true)} />
            <Button label={text.repeat(round)} onPress={() => setFresh(false)} />
            <Text style={{ color: t.muted, fontSize: t.textXs, textAlign: 'center' }}>{text.repeatLine}</Text>
          </>
        ) : (
          <>
            <Text style={{ color: t.ink, fontSize: t.textLg, fontWeight: t.weightSemibold, letterSpacing: -0.25 }}>{text.predict(pupil.name)}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space2 }}>
              {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                <Button key={n} label={String(n)} onPress={() => start(n)} />
              ))}
            </View>
            <Button kind="ghost" label={text.skip} onPress={() => start()} />
          </>
        )}
        <Button kind="ghost" label={text.cancel} onPress={onClose} />
      </View>
    </Modal>
  )
}
