import { Inter } from 'next/font/google'
import type { ReactNode } from 'react'
import { APPLY_BEFORE_PAINT } from '../lib/preferences'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata = { title: 'Pupilo', description: 'Um aluno que só sabe o que você ensinou.' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string from lib/preferences.ts, so the stored choices apply before the first paint */}
        <script dangerouslySetInnerHTML={{ __html: APPLY_BEFORE_PAINT }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
