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

export default function Site() {
  return <Landing />
}
