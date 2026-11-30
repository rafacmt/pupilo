import Link from 'next/link'
import { HowItWorks } from '../../../components/onboarding/HowItWorks'
import { Page } from '../../../components/shell/Page'

export const metadata = { title: 'Como funciona · Pupilo' }

export default function About() {
  return (
    <Page title="Como funciona" line="Você aprende um assunto ensinando um pupilo que só sabe o que você explicou.">
      <HowItWorks />
      <div>
        <Link className="primary" href="/">
          Ir para a prateleira
        </Link>
      </div>
    </Page>
  )
}
