import { PageShell } from '../../../components/onboarding/PageShell'
import { Preferences } from '../../../components/preferences/Preferences'

export const metadata = { title: 'Preferências · Pupilo' }

export default function PreferencesPage() {
  return (
    <PageShell title="Preferências">
      <p className="muted">Movimento, tamanho do texto e áreas de estudo. Valem só neste navegador.</p>
      <Preferences />
    </PageShell>
  )
}
