import type { Viewport } from 'next'
import type { ReactNode } from 'react'
import { APPLY_BEFORE_PAINT } from '../lib/preferences'
import './globals.css'

/** Kept out of search engines until launch: no page is indexed and no link is followed. Shared links still show their preview. */
export const metadata = {
  title: 'Pupilo',
  description: 'Um aluno que só sabe o que você ensinou.',
  robots: { index: false, follow: false },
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

/**
 * Every modal dialog closes on a click on its backdrop, a click that starts and ends outside its box. The backdrop is
 * part of the dialog element, so the click's target is the dialog itself and only its position tells them apart.
 */
const CLOSE_ON_BACKDROP = `var down;addEventListener('pointerdown',function(e){down=e.target},true);addEventListener('click',function(e){var d=e.target;if(d!==down||!d||d.tagName!=='DIALOG'||!d.open)return;var r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()})`

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string from lib/preferences.ts, so the stored choices apply before the first paint */}
        <script dangerouslySetInnerHTML={{ __html: APPLY_BEFORE_PAINT }} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string above, which closes any dialog on a click on its backdrop */}
        <script dangerouslySetInnerHTML={{ __html: CLOSE_ON_BACKDROP }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
