import { isExample } from '@pupilo/lib/examples'
import type { PupilRecord } from '@pupilo/lib/pupils'
import { Link, useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { useText } from '@/i18n'
import { DrawnPupil } from '@/pupil/DrawnPupil'
import { Page } from '@/shell/Page'
import { usePupils } from '@/store'
import { useTokens } from '@/theme/useTokens'
import { Button } from '@/ui/Button'

const TEXT = {
  pt: {
    shelf: 'Prateleira',
    open: (name: string, topic: string) => `Abrir ${name}, ${topic}`,
    example: 'Exemplo',
    empty: 'Nenhum pupilo na prateleira.',
    create: 'Novo pupilo',
    blank: 'Este é um caderno em branco.',
    intro1: 'Você ensina um assunto com as suas palavras. O pupilo anota e só sabe o que você explicou.',
    intro2: 'Depois, três especialistas fazem 6 perguntas a ele. O que ele não souber volta para você.',
    intro3: 'Ele não corrige você: se você ensinar algo errado, ele anota do mesmo jeito.',
    start: 'Começar',
  },
  en: {
    shelf: 'Shelf',
    open: (name: string, topic: string) => `Open ${name}, ${topic}`,
    example: 'Example',
    empty: 'No pupils on the shelf.',
    create: 'New pupil',
    blank: 'This is a blank notebook.',
    intro1: 'You teach a topic in your own words. The pupil takes notes and knows only what you explained.',
    intro2: "Then three experts ask it 6 questions. Whatever it doesn't know comes back to you.",
    intro3: "It doesn't correct you: if you teach something wrong, it writes it down just the same.",
    start: 'Start',
  },
}

/** The shelf, as at /app on the web: each pupil standing on a grey board, two to a row. */
export default function Shelf() {
  const text = useText(TEXT)
  const t = useTokens()
  const [pupils] = usePupils()
  const router = useRouter()
  const shown = pupils.filter((p) => !p.archived)
  // The web's first run takes the empty shelf's place: what the user will do, then the steps of a new pupil.
  if (!pupils.length)
    return (
      <Page title={text.blank}>
        {[text.intro1, text.intro2, text.intro3].map((line) => (
          <Text key={line} style={{ color: t.ink, fontSize: t.textMd, lineHeight: 24 }}>
            {line}
          </Text>
        ))}
        <Button kind="primary" label={text.start} onPress={() => router.push('/create')} />
      </Page>
    )
  return (
    <Page title={text.shelf}>
      <Button label={text.create} onPress={() => router.push('/create')} />
      {shown.length ? (
        // ponytail: a wrapped row, not a virtualised list; a FlashList when a shelf holds hundreds.
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: t.space6 }}>
          {shown.map((pupil) => (
            <Book key={pupil.id} pupil={pupil} />
          ))}
        </View>
      ) : (
        <Text style={{ color: t.muted, fontSize: t.textMd }}>{text.empty}</Text>
      )}
    </Page>
  )
}

function Book({ pupil }: { pupil: PupilRecord }) {
  const text = useText(TEXT)
  const t = useTokens()
  return (
    <Link href={`/pupils/${pupil.id}`} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text.open(pupil.name, pupil.topic)}
        style={{ width: '50%', alignItems: 'center', gap: t.space2 }}
      >
        <DrawnPupil pupil={pupil} width={96} />
        <View style={{ alignSelf: 'stretch', height: t.space2, marginHorizontal: t.space2, borderRadius: t.radiusXs, backgroundColor: t.shelfEdge }} />
        <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{pupil.name}</Text>
        <Text style={{ color: t.muted, fontSize: t.textXs, textAlign: 'center' }} numberOfLines={2}>
          {pupil.topic}
        </Text>
        {isExample(pupil) && <Text style={{ color: t.muted, fontSize: t.textXs }}>{text.example}</Text>}
      </Pressable>
    </Link>
  )
}
