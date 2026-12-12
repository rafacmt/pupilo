import type { ReactNode } from 'react'
import { ScrollView, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTokens } from '../theme/useTokens'

/** The frame of a tab's page, as components/shell/Page on the web: its title, then the content, in the page gutter. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  const t = useTokens()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={{ backgroundColor: t.page }}
      contentContainerStyle={{ paddingTop: insets.top + t.space5, paddingHorizontal: t.pageGutter, paddingBottom: t.space7, gap: t.space5 }}
    >
      <Text accessibilityRole="header" style={{ color: t.ink, fontSize: t.textXl, fontWeight: t.weightSemibold }}>
        {title}
      </Text>
      {children}
    </ScrollView>
  )
}
