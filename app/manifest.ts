import type { MetadataRoute } from 'next'

/** The web app manifest, so the app can be added to a home screen and open on the shelf without the browser's bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pupilo',
    short_name: 'Pupilo',
    description: 'Um aluno que só sabe o que você ensinou.',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    background_color: '#fafafb',
    theme_color: '#fafafb',
    icons: [
      { src: '/icons/192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
