'use client'

import type { ReactNode } from 'react'
import { type SubPage, SubPages } from '../../../components/shell/SubPages'
import { useText } from '../../../lib/i18n'

const TEXT: Record<'pt' | 'en', { title: string; pages: SubPage[] }> = {
  pt: {
    title: 'Ajustes',
    pages: [
      { href: '/settings/appearance', label: 'Aparência', line: 'Idioma, tema, estilo do pupilo e texto', figure: 'pencil', anchor: 'aparencia' },
      { href: '/settings/accessibility', label: 'Acessibilidade', line: 'Reduzir movimento', figure: 'steps', anchor: 'acessibilidade' },
      { href: '/settings/voice', label: 'Voz e microfone', line: 'A voz do pupilo e se você fala ou escreve', figure: 'mic', anchor: 'voz' },
      { href: '/settings/study', label: 'Estudo', line: 'As áreas sugeridas e o modo desenho', figure: 'guide', anchor: 'estudo' },
      { href: '/settings/data', label: 'Seus dados', line: 'Exportar, importar e apagar os pupilos', figure: 'cards', anchor: 'dados' },
      { href: '/settings/privacy', label: 'Privacidade', line: 'O que fica aqui e o que sai', figure: 'stamp', anchor: 'privacidade' },
      { href: '/settings/dev', label: 'Em teste', line: 'O que ainda está em teste', figure: 'ruler', anchor: 'dev' },
    ],
  },
  en: {
    title: 'Settings',
    pages: [
      { href: '/settings/appearance', label: 'Appearance', line: 'Language, theme, style and text size', figure: 'pencil', anchor: 'aparencia' },
      { href: '/settings/accessibility', label: 'Accessibility', line: 'Reduce motion', figure: 'steps', anchor: 'acessibilidade' },
      { href: '/settings/voice', label: 'Voice and microphone', line: "The pupil's voice, speaking or writing", figure: 'mic', anchor: 'voz' },
      { href: '/settings/study', label: 'Study', line: 'The suggested areas and drawing mode', figure: 'guide', anchor: 'estudo' },
      { href: '/settings/data', label: 'Your data', line: 'Export, import and erase your pupils', figure: 'cards', anchor: 'dados' },
      { href: '/settings/privacy', label: 'Privacy', line: 'What stays here and what leaves', figure: 'stamp', anchor: 'privacidade' },
      { href: '/settings/dev', label: 'Experimental', line: 'What is still being tested', figure: 'ruler', anchor: 'dev' },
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
