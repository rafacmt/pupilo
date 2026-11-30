import { PageShell } from '../../components/onboarding/PageShell'
import { Preferences } from '../../components/preferences/Preferences'

export const metadata = { title: 'Preferências · Pupilo' }

export default function PreferencesPage() {
  return (
    <PageShell title="Preferências">
      <p className="muted">Estas escolhas valem só para este navegador.</p>
      <Preferences />
    </PageShell>
  )
}
