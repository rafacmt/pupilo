import type { ReactNode } from 'react'
import { Page } from '../../../components/shell/Page'

const PAGES = [
  { href: '/settings', label: 'Preferências' },
  { href: '/settings/voice', label: 'Voz' },
  { href: '/settings/class', label: 'Prova para a turma' },
  { href: '/settings/privacy', label: 'Privacidade e dados' },
  { href: '/settings/about', label: 'Como funciona' },
]

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Page title="Ajustes" tabs={{ label: 'Ajustes', items: PAGES }}>
      {children}
    </Page>
  )
}
