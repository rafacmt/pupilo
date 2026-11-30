'use client'

import type { ReactNode } from 'react'
import { SubPages } from '../../../components/shell/SubPages'
import { useText } from '../../../lib/i18n'

const TEXT = {
  pt: {
    title: 'Progresso',
    pages: [
      { href: '/progress/overview', label: 'Visão geral', anchor: 'professor' },
      { href: '/progress/achievements', label: 'Conquistas', anchor: 'conquistas' },
      { href: '/progress/badges', label: 'Insígnias' },
      { href: '/progress/levels', label: 'Níveis e título', anchor: 'niveis' },
      { href: '/progress/teaching', label: 'Como você ensina' },
    ],
  },
  en: {
    title: 'Progress',
    pages: [
      { href: '/progress/overview', label: 'Overview', anchor: 'professor' },
      { href: '/progress/achievements', label: 'Achievements', anchor: 'conquistas' },
      { href: '/progress/badges', label: 'Badges' },
      { href: '/progress/levels', label: 'Levels and title', anchor: 'niveis' },
      { href: '/progress/teaching', label: 'How you teach' },
    ],
  },
}

export default function Layout({ children }: { children: ReactNode }) {
  const t = useText(TEXT)
  return (
    <SubPages title={t.title} base="/progress" pages={t.pages}>
      {children}
    </SubPages>
  )
}
