import { PageShell } from '../../../components/onboarding/PageShell'
import { Preferences } from '../../../components/preferences/Preferences'

export const metadata = { title: 'Preferências · Pupilo' }

export default function PreferencesPage() {
  return (
    <PageShell title="Preferências">
      <p className="muted">Ficam guardadas só neste navegador. Você muda quando quiser.</p>
      <Preferences />
    </PageShell>
  )
}
