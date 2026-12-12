import type { Metadata } from 'next'
import { COPY } from '../components/site/copy'
import { Landing } from '../components/site/Landing'

const url = 'https://usepupilo.com/'
const title = `${COPY.pt.tabTitle} · Pupilo`
const description =
  'Estude ensinando um aluno virtual. Ele anota o que você ensina e faz uma prova para mostrar o que entendeu e o que ficou faltando. Experimente sem cadastro.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url, types: { 'text/markdown': '/llms.txt' } },
  openGraph: { title, description, url, type: 'website', locale: 'pt_BR', siteName: 'Pupilo' },
  twitter: { card: 'summary_large_image', title, description },
}

/** Structured data for crawlers: what Pupilo is, that the demo is free, and who publishes it. Nothing is charged today, so the planned prices on `/precos` are not offers. */
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      '@id': `${url}#app`,
      name: 'Pupilo',
      url,
      description,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      inLanguage: ['pt-BR', 'en'],
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
      license: 'https://github.com/rafacmt/pupilo/blob/main/LICENSE',
      publisher: { '@id': `${url}#organization` },
    },
    {
      '@type': 'Organization',
      '@id': `${url}#organization`,
      name: 'Pupilo',
      url,
      logo: 'https://usepupilo.com/icons/512.png',
      sameAs: ['https://github.com/rafacmt/pupilo'],
    },
  ],
}

export default function Site() {
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed object from this file, serialised as JSON-LD */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Landing />
    </>
  )
}
