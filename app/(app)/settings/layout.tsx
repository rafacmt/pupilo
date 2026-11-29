import type { ReactNode } from 'react'
import { Tabs } from '../../../components/shell/Tabs'

const PAGES = [
  { href: '/settings', label: 'Preferências' },
  { href: '/settings/voice', label: 'Voz' },
  { href: '/settings/privacy', label: 'Privacidade e dados' },
  { href: '/settings/about', label: 'Como funciona' },
]

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <Tabs label="Ajustes" items={PAGES} />
      {children}
    </>
  )
}
