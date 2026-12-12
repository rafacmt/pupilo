import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Appearance } from 'react-native'
import { usePreferences } from '@/store'
import { tokens } from '@/theme/tokens'
import { useTokens } from '@/theme/useTokens'

export default function RootLayout() {
  const [{ theme }] = usePreferences()
  const t = useTokens()
  // The theme picked in Ajustes also reaches the native tab bar and system views.
  useEffect(() => Appearance.setColorScheme(theme === 'system' ? 'unspecified' : theme), [theme])
  return (
    <>
      <StatusBar style={t === tokens.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: t.page },
          headerStyle: { backgroundColor: t.page },
          headerTintColor: t.ink,
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="pupils/[id]/index" />
        <Stack.Screen name="pupils/[id]/notebook" />
        <Stack.Screen name="create" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  )
}
