import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { useText } from '@/i18n'
import { DrawnPupil } from '@/pupil/DrawnPupil'
import { Page } from '@/shell/Page'
import { usePupils } from '@/store'
import { useTokens } from '@/theme/useTokens'

const TEXT = {
  pt: { pupils: 'Pupilos', open: (name: string, topic: string) => `Abrir ${name}, ${topic}` },
  en: { pupils: 'Pupils', open: (name: string, topic: string) => `Open ${name}, ${topic}` },
}

/** Every pupil as a list, the sheet the web's phone bar opens from "Pupilos". */
export default function Pupils() {
  const text = useText(TEXT)
  const t = useTokens()
  const [pupils] = usePupils()
  return (
    <Page title={text.pupils}>
      <View style={{ backgroundColor: t.surface, borderRadius: t.radiusMd, borderColor: t.border, borderWidth: 1 }}>
        {pupils.map((pupil, i) => (
          <Link key={pupil.id} href={`/pupils/${pupil.id}`} asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={text.open(pupil.name, pupil.topic)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.space3,
                padding: t.space3,
                minHeight: t.control,
                borderTopWidth: i ? 1 : 0,
                borderColor: t.border,
              }}
            >
              <DrawnPupil pupil={pupil} width={32} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightMedium }}>{pupil.name}</Text>
                <Text style={{ color: t.muted, fontSize: t.textXs }}>{pupil.topic}</Text>
              </View>
            </Pressable>
          </Link>
        ))}
      </View>
    </Page>
  )
}
