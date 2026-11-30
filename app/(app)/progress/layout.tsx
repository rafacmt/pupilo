import type { ReactNode } from 'react'
import { SubPages } from '../../../components/shell/SubPages'

const PAGES = [
  { href: '/progress/overview', label: 'Visão geral', anchor: 'professor' },
  { href: '/progress/achievements', label: 'Conquistas', anchor: 'conquistas' },
  { href: '/progress/badges', label: 'Insígnias' },
  { href: '/progress/levels', label: 'Níveis e título', anchor: 'niveis' },
  { href: '/progress/teaching', label: 'Como você ensina' },
]

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SubPages title="Progresso" base="/progress" pages={PAGES}>
      {children}
    </SubPages>
  )
}
