import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { COPY } from '../components/site/copy'
import { Landing } from '../components/site/Landing'
import { type Locale, localeOf } from '../lib/core/locale'

/** The request's first language: Portuguese for any `pt-*`, English for another, Portuguese when it names none, as link previews often do. */
async function requestLocale(): Promise<Locale> {
  return localeOf((await headers()).get('accept-language') || 'pt')
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale()
  const { tabTitle, share } = COPY[locale]
  const image = { url: `/og/${locale}.png`, width: 1200, height: 630, alt: share.image }
  return {
    title: `${tabTitle} · Pupilo`,
    description: share.description,
    openGraph: {
      title: share.title,
      description: share.description,
      type: 'website',
      locale: locale === 'pt' ? 'pt_BR' : 'en_US',
      alternateLocale: locale === 'pt' ? 'en_US' : 'pt_BR',
      siteName: 'Pupilo',
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: share.title, description: share.description, images: [image] },
  }
}

export default async function Site() {
  return <Landing initial={await requestLocale()} />
}
