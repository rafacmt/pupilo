import type { ReactNode } from 'react'
import { APPLY_BEFORE_PAINT } from '../lib/preferences'
import './globals.css'

/** Kept out of search engines until launch: no page is indexed and no link is followed. Shared links still show their preview. */
export const metadata = {
  title: 'Pupilo',
  description: 'Um aluno que só sabe o que você ensinou.',
  robots: { index: false, follow: false },
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string from lib/preferences.ts, so the stored choices apply before the first paint */}
        <script dangerouslySetInnerHTML={{ __html: APPLY_BEFORE_PAINT }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
