import { HowItWorks } from '../../components/onboarding/HowItWorks'
import { PageShell } from '../../components/onboarding/PageShell'

export const metadata = { title: 'Como Funciona · Pupilo' }

export default function About() {
  return (
    <PageShell title="Como Funciona">
      <p>Uma boa forma de dominar um assunto é conseguir ensiná-lo a alguém. Aqui você tem um pupilo que aprende com você o assunto que você escolher.</p>
      <HowItWorks />
    </PageShell>
  )
}
