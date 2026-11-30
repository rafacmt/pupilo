import Link from 'next/link'
import { HowItWorks } from '../../components/onboarding/HowItWorks'
import { PageShell } from '../../components/onboarding/PageShell'

export const metadata = { title: 'Como Funciona · Pupilo' }

export default function About() {
  return (
    <PageShell title="Como Funciona">
      <p>Você aprende um assunto ensinando um pupilo que só sabe o que você explicou.</p>
      <HowItWorks />
      <div>
        <Link className="primary" href="/">
          Ver Prateleira
        </Link>
      </div>
    </PageShell>
  )
}
