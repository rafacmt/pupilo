import type { ReactNode } from 'react'
import { SubPages } from '../../../components/shell/SubPages'

const PAGES = [
  { href: '/settings/appearance', label: 'Aparência', anchor: 'aparencia' },
  { href: '/settings/voice', label: 'Voz e fala', anchor: 'voz' },
  { href: '/settings/study', label: 'Estudo', anchor: 'estudo' },
  { href: '/settings/data', label: 'Seus dados', anchor: 'dados' },
  { href: '/settings/privacy', label: 'Privacidade', anchor: 'privacidade' },
  { href: '/settings/dev', label: 'Dev Tools', anchor: 'dev' },
]

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SubPages title="Ajustes" base="/settings" pages={PAGES}>
      {children}
    </SubPages>
  )
}
