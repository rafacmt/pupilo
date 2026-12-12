import type { Metadata } from 'next'
import { Document } from '../../components/site/Document'
import { PRICING } from '../../components/site/documents'

const url = 'https://usepupilo.com/precos'
const title = `${PRICING.pt.title} · Pupilo`
const description = PRICING.pt.notice

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Pupilo',
    images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: 'Um caderno laranja com rosto, o aluno virtual do Pupilo.' }],
  },
}

export default function Page() {
  return <Document doc={PRICING} />
}
