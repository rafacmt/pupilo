import type { PupilRecord } from '@pupilo/lib/pupils'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert, Modal, Text, TextInput, View } from 'react-native'
import { useText } from '@/i18n'
import { NAME_MAX } from '@/onboarding/create'
import { usePupils, useWrite } from '@/store'
import { useTokens } from '@/theme/useTokens'
import { sharePupil } from '@/transfer'
import { Button } from '@/ui/Button'

const TEXT = {
  pt: {
    rename: 'Renomear',
    renameLine: 'Até 16 caracteres. O caderno, as provas e as conquistas continuam os mesmos.',
    newName: 'Novo nome',
    save: 'Salvar',
    export: 'Exportar',
    archive: (archived: boolean): string => (archived ? 'Desarquivar' : 'Arquivar'),
    erase: 'Apagar',
    eraseTitle: (name: string) => `Apagar ${name}?`,
    eraseLine: (name: string) =>
      `O caderno, a conversa, as provas e o diploma de ${name} somem deste aparelho. As conquistas que vieram só de ${name} também saem, e o seu título pode mudar. Não tem volta.`,
    cancel: 'Cancelar',
  },
  en: {
    rename: 'Rename',
    renameLine: 'Up to 16 characters. The notebook, the exams and the achievements stay the same.',
    newName: 'New name',
    save: 'Save',
    export: 'Export',
    archive: (archived: boolean) => (archived ? 'Unarchive' : 'Archive'),
    erase: 'Delete',
    eraseTitle: (name: string) => `Delete ${name}?`,
    eraseLine: (name: string) =>
      `${name}'s notebook, conversation, exams and diploma leave this device. The achievements that came only from ${name} go too, and your title may change. There is no undo.`,
    cancel: 'Cancel',
  },
}

/** The pupil's "…" menu, as room/PupilMenu on the web: rename, export, archive and delete. */
export function PupilMenu({ pupil, onClose }: { pupil: PupilRecord; onClose: () => void }) {
  const t = useTokens()
  const text = useText(TEXT)
  const router = useRouter()
  const write = useWrite()
  const [, update] = usePupils()
  const [name, setName] = useState(pupil.name)
  const save = (change: (p: PupilRecord) => PupilRecord) => {
    write(pupil.id, change)
    onClose()
  }
  const erase = () =>
    Alert.alert(text.eraseTitle(pupil.name), text.eraseLine(pupil.name), [
      { text: text.cancel, style: 'cancel' },
      {
        text: text.erase,
        style: 'destructive',
        onPress: () => {
          onClose()
          router.back()
          update((all) => all.filter((p) => p.id !== pupil.id))
        },
      },
    ])
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, padding: t.space5, gap: t.space4, backgroundColor: t.page }}>
        <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{text.rename}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          maxLength={NAME_MAX}
          accessibilityLabel={text.newName}
          placeholder={text.newName}
          placeholderTextColor={t.disabled}
          style={{
            minHeight: t.control,
            padding: t.space3,
            borderRadius: t.radiusMd,
            borderWidth: 1,
            borderColor: t.border,
            backgroundColor: t.surface,
            color: t.ink,
            fontSize: t.textMd,
          }}
        />
        <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.renameLine}</Text>
        <Button
          kind="primary"
          label={text.save}
          disabled={!name.trim() || name.trim() === pupil.name}
          onPress={() => save((p) => ({ ...p, name: name.trim() }))}
        />
        <Button label={text.export} onPress={() => sharePupil(pupil)} />
        <Button label={text.archive(Boolean(pupil.archived))} onPress={() => save(({ archived, ...p }) => (archived ? p : { ...p, archived: true }))} />
        <Button kind="danger" label={text.erase} onPress={erase} />
        <Button kind="ghost" label={text.cancel} onPress={onClose} />
      </View>
    </Modal>
  )
}
