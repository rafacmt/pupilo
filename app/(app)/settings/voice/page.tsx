import { PageShell } from '../../../../components/onboarding/PageShell'
import { VoiceSettings } from '../../../../components/preferences/Preferences'

export const metadata = { title: 'Voz · Pupilo' }

export default function VoicePage() {
  return (
    <PageShell title="Voz">
      <p className="muted">A voz que lê o que o pupilo diz e o jeito de ensinar, falando ou escrevendo.</p>
      <VoiceSettings />
    </PageShell>
  )
}
