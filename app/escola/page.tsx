import type { Metadata } from 'next'
import { Document } from '../../components/site/Document'
import { SCHOOL } from '../../components/site/documents'

const url = 'https://usepupilo.com/escola'
const title = 'Provas por link para a turma · Pupilo Escola'
const description = 'Crie uma prova e compartilhe o link com a turma. Cada estudante ensina um aluno virtual que faz a mesma prova. A demonstração é grátis.'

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
    images: ['https://usepupilo.com/opengraph-image.png'],
  },
}

export default function School() {
  return <Document doc={SCHOOL} />
}
