import Link from 'next/link'
import { HowItWorks } from '../../../../components/onboarding/HowItWorks'
import { PageShell } from '../../../../components/onboarding/PageShell'

export const metadata = { title: 'Como funciona · Pupilo' }

export default function About() {
  return (
    <PageShell title="Como funciona">
      <p className="muted">Você aprende um assunto ensinando um pupilo que só sabe o que você explicou.</p>
      <HowItWorks />
      <div>
        <Link className="primary" href="/">
          Ir para a prateleira
        </Link>
      </div>
    </PageShell>
  )
}
