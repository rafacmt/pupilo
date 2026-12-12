import type { Metadata } from 'next'
import { COPY } from '../components/site/copy'
import { Landing } from '../components/site/Landing'

const title = 'Pupilo: aprenda ensinando um aluno virtual que só sabe o que você ensinou'
const description =
  'Para estudantes e professores do ensino fundamental e médio. Você ensina um aluno virtual com as suas palavras, examinadores fazem uma prova com ele, e a nota mostra o que faltou você explicar.'

export const metadata: Metadata = {
  title: `${COPY.pt.tabTitle} · Pupilo`,
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, type: 'website', locale: 'pt_BR', alternateLocale: 'en_US', siteName: 'Pupilo', url: '/' },
  twitter: { card: 'summary_large_image', title, description },
}

export default function Site() {
  return <Landing />
}
