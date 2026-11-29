import type { ReactNode } from 'react'
import { Page } from '../../../components/shell/Page'

const PAGES = [
  { href: '/progress', label: 'Visão geral' },
  { href: '/progress/achievements', label: 'Conquistas' },
  { href: '/progress/levels', label: 'Níveis e título' },
]

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Page title="Progresso" tabs={{ label: 'Progresso', items: PAGES }} wide>
      {children}
    </Page>
  )
}
