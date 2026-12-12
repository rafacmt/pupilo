import { NativeTabs } from 'expo-router/native-tabs'
import { useText } from '@/i18n'
import { useTokens } from '@/theme/useTokens'

const TEXT = {
  pt: { shelf: 'Prateleira', pupils: 'Pupilos', progress: 'Progresso', settings: 'Ajustes' },
  en: { shelf: 'Shelf', pupils: 'Pupils', progress: 'Progress', settings: 'Settings' },
}

/** The phone's bar from the web (components/shell/AppShell below 900px), as the platform's own tab bar. */
export default function TabsLayout() {
  const text = useText(TEXT)
  const t = useTokens()
  return (
    <NativeTabs backgroundColor={t.page} indicatorColor={t.subtle} labelStyle={{ selected: { color: t.ink } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{text.shelf}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="books.vertical" md="shelves" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pupils">
        <NativeTabs.Trigger.Label>{text.pupils}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.2" md="group" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Label>{text.progress}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.bar" md="bar_chart" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{text.settings}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
