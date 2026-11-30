'use client'

import type { ReactNode } from 'react'
import { SubPages } from '../../../components/shell/SubPages'
import { useText } from '../../../lib/i18n'

const TEXT = {
  pt: {
    title: 'Ajustes',
    pages: [
      { href: '/settings/appearance', label: 'Aparência', anchor: 'aparencia' },
      { href: '/settings/voice', label: 'Voz e microfone', anchor: 'voz' },
      { href: '/settings/study', label: 'Estudo', anchor: 'estudo' },
      { href: '/settings/data', label: 'Seus dados', anchor: 'dados' },
      { href: '/settings/privacy', label: 'Privacidade', anchor: 'privacidade' },
      { href: '/settings/dev', label: 'Em teste', anchor: 'dev' },
    ],
  },
  en: {
    title: 'Settings',
    pages: [
      { href: '/settings/appearance', label: 'Appearance', anchor: 'aparencia' },
      { href: '/settings/voice', label: 'Voice and microphone', anchor: 'voz' },
      { href: '/settings/study', label: 'Study', anchor: 'estudo' },
      { href: '/settings/data', label: 'Your data', anchor: 'dados' },
      { href: '/settings/privacy', label: 'Privacy', anchor: 'privacidade' },
      { href: '/settings/dev', label: 'Experimental', anchor: 'dev' },
    ],
  },
}

export default function Layout({ children }: { children: ReactNode }) {
  const t = useText(TEXT)
  return (
    <SubPages title={t.title} base="/settings" pages={t.pages}>
      {children}
    </SubPages>
  )
}
