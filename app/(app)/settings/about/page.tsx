import Link from 'next/link'
import { HowItWorks } from '../../../../components/onboarding/HowItWorks'

export const metadata = { title: 'Como funciona · Pupilo' }

export default function About() {
  return (
    <>
      <p className="muted">Você aprende um assunto ensinando um pupilo que só sabe o que você explicou.</p>
      <HowItWorks />
      <div>
        <Link className="primary" href="/">
          Ir para a prateleira
        </Link>
      </div>
    </>
  )
}
