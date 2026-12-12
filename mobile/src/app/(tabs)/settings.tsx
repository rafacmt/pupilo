import { AREAS, type Area } from '@pupilo/lib/pupils'
import { useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { useLocale, useText } from '@/i18n'
import { Page } from '@/shell/Page'
import { eraseAll, usePreferences, usePupils, useVoice } from '@/store'
import { useTokens } from '@/theme/useTokens'
import { pickPupil, sharePupil } from '@/transfer'
import { Button } from '@/ui/Button'
import { Choice } from '@/ui/Choice'

const TEXT = {
  pt: {
    settings: 'Ajustes',
    language: 'Idioma',
    theme: 'Tema',
    system: 'Sistema',
    light: 'Claro',
    dark: 'Escuro',
    areas: 'Áreas de estudo',
    areasLine: 'Os assuntos sugeridos para um novo pupilo vêm destas áreas.',
    voice: 'O pupilo lê as respostas em voz alta',
    on: 'Ligado',
    off: 'Desligado',
    data: 'Seus dados',
    dataLine: 'Os pupilos ficam neste aparelho. Uma mensagem só sai dele quando você ensina ou faz uma prova.',
    export: (name: string) => `Exportar ${name}`,
    import: 'Importar um pupilo',
    imported: (name: string) => `${name} chegou na prateleira.`,
    tooLarge: 'Esse arquivo é grande demais.',
    unreadable: 'Não deu para ler esse arquivo.',
    notPupil: 'Esse arquivo não é um pupilo exportado.',
    erase: 'Apagar tudo',
    eraseTitle: 'Apagar tudo deste aparelho?',
    eraseLine: 'Os pupilos, as provas e os ajustes somem e não voltam. Exporte antes o que quiser guardar.',
    cancel: 'Cancelar',
  },
  en: {
    settings: 'Settings',
    language: 'Language',
    theme: 'Theme',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    areas: 'Study areas',
    areasLine: 'The topics suggested for a new pupil come from these areas.',
    voice: 'The pupil reads its replies aloud',
    on: 'On',
    off: 'Off',
    data: 'Your data',
    dataLine: 'The pupils stay on this device. A message leaves it only when you teach or take an exam.',
    export: (name: string) => `Export ${name}`,
    import: 'Import a pupil',
    imported: (name: string) => `${name} is on the shelf.`,
    tooLarge: 'That file is too large.',
    unreadable: "Couldn't read that file.",
    notPupil: "That file isn't an exported pupil.",
    erase: 'Erase everything',
    eraseTitle: 'Erase everything on this device?',
    eraseLine: 'The pupils, exams and settings go away for good. Export what you want to keep first.',
    cancel: 'Cancel',
  },
}

/** "Ajustes" (/settings on the web): appearance, study, voice and the user's data. */
export default function Settings() {
  const t = useTokens()
  const locale = useLocale()
  const text = useText(TEXT)
  const [preferences, set] = usePreferences()
  const [voice, setVoice] = useVoice()
  const [pupils, update] = usePupils()
  const [said, setSaid] = useState<string | null>(null)
  const toggle = (area: Area) => set({ areas: preferences.areas.includes(area) ? preferences.areas.filter((a) => a !== area) : [...preferences.areas, area] })

  async function importOne() {
    const result = await pickPupil()
    if (result === null) return
    if (typeof result === 'string') return setSaid(text[result])
    update((all) => [...all, result])
    setSaid(text.imported(result.name))
  }

  const erase = () =>
    Alert.alert(text.eraseTitle, text.eraseLine, [
      { text: text.cancel, style: 'cancel' },
      { text: text.erase, style: 'destructive', onPress: eraseAll },
    ])

  return (
    <Page title={text.settings}>
      <Choice
        label={text.language}
        value={preferences.locale}
        options={[
          { value: 'pt', label: 'Português' },
          { value: 'en', label: 'English' },
        ]}
        onChange={(locale) => set({ locale })}
      />
      <Choice
        label={text.theme}
        value={preferences.theme}
        options={[
          { value: 'system', label: text.system },
          { value: 'light', label: text.light },
          { value: 'dark', label: text.dark },
        ]}
        onChange={(theme) => set({ theme })}
      />
      <Choice
        label={text.voice}
        value={voice ? 'on' : 'off'}
        options={[
          { value: 'on', label: text.on },
          { value: 'off', label: text.off },
        ]}
        onChange={(v) => setVoice(v === 'on')}
      />
      <View style={{ gap: t.space2 }}>
        <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{text.areas}</Text>
        <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.areasLine}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space2 }}>
          {AREAS.map((a) => (
            <Button key={a.value} label={locale === 'pt' ? a.label : a.en} selected={preferences.areas.includes(a.value)} onPress={() => toggle(a.value)} />
          ))}
        </View>
      </View>
      <View style={{ gap: t.space2 }}>
        <Text accessibilityRole="header" style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>
          {text.data}
        </Text>
        <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.dataLine}</Text>
        {pupils.map((p) => (
          <Button key={p.id} label={text.export(p.name)} onPress={() => sharePupil(p)} />
        ))}
        <Button label={text.import} onPress={importOne} />
        {said && (
          <Text accessibilityLiveRegion="polite" style={{ color: t.ink, fontSize: t.textXs }}>
            {said}
          </Text>
        )}
        <Button kind="danger" label={text.erase} onPress={erase} />
      </View>
    </Page>
  )
}
