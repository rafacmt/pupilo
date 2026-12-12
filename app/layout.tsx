import type { Viewport } from 'next'
import type { ReactNode } from 'react'
import { APPLY_BEFORE_PAINT } from '../lib/preferences'
import './globals.css'

/** The public pages are indexed. A pupil's pages, the settings, a class exam's link and a class panel say `noindex` in their own metadata. */
export const metadata = {
  metadataBase: new URL('https://usepupilo.com'),
  title: 'Pupilo',
  description: 'Um aluno que só sabe o que você ensinou.',
  icons: { icon: '/icons/192.png' },
  appleWebApp: { capable: true, title: 'Pupilo', statusBarStyle: 'default' as const },
}

/** The browser and home-screen bar take the page colour of each theme (`--page` in `tokens.css`). */
export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafafb' },
    { media: '(prefers-color-scheme: dark)', color: '#141417' },
  ],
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
