import { HowItWorks } from '../../../components/onboarding/HowItWorks'
import { Localized } from '../../../components/shell/Localized'
import { Page } from '../../../components/shell/Page'
import { WatchTour } from '../../../components/tour/Tour'
import { ButtonLink } from '../../../components/ui/Button'

export const metadata = { title: 'Como funciona · Pupilo' }

export default function About() {
  return (
    <Page
      title={{ pt: 'Como funciona', en: 'How it works' }}
      line={
        <Localized
          pt="Você ensina um assunto a um pupilo que só sabe o que você explicou."
          en="You teach a topic to a pupil that knows only what you explained."
        />
      }
    >
      <HowItWorks />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <WatchTour />
        <ButtonLink variant="quiet" href="/app">
          <Localized pt="Ir para a prateleira" en="Go to the shelf" />
        </ButtonLink>
      </div>
    </Page>
  )
}
