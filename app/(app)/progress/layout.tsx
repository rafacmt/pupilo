'use client'

import type { ReactNode } from 'react'
import { type SubPage, SubPages } from '../../../components/shell/SubPages'
import { useText } from '../../../lib/i18n'

const TEXT: Record<'pt' | 'en', { title: string; pages: SubPage[] }> = {
  pt: {
    title: 'Progresso',
    pages: [
      { href: '/progress/overview', label: 'Visão geral', line: 'Seu título, dias com aula e números', figure: 'report', anchor: 'professor' },
      { href: '/progress/achievements', label: 'Conquistas', line: 'As medalhas do seu jeito de ensinar', figure: 'star', anchor: 'conquistas' },
      { href: '/progress/badges', label: 'Insígnias', line: 'Pontos e os acessórios que eles liberam', figure: 'stamp' },
      { href: '/progress/levels', label: 'Níveis e título', line: 'O nível de cada pupilo e o seu título', figure: 'steps', anchor: 'niveis' },
      { href: '/progress/teaching', label: 'Como você ensina', line: 'Falado, digitado ou colado', figure: 'pencil' },
    ],
  },
  en: {
    title: 'Progress',
    pages: [
      { href: '/progress/overview', label: 'Overview', line: 'Your title, days taught and numbers', figure: 'report', anchor: 'professor' },
      { href: '/progress/achievements', label: 'Achievements', line: 'The medals for how you teach', figure: 'star', anchor: 'conquistas' },
      { href: '/progress/badges', label: 'Badges', line: 'Points and the accessories they release', figure: 'stamp' },
      { href: '/progress/levels', label: 'Levels and title', line: "Each pupil's level and your title", figure: 'steps', anchor: 'niveis' },
      { href: '/progress/teaching', label: 'How you teach', line: 'Spoken, typed or pasted', figure: 'pencil' },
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
