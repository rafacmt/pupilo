import { PageShell } from '../../components/onboarding/PageShell'
import { Preferences } from '../../components/preferences/Preferences'

export const metadata = { title: 'Preferências · Pupilo' }

export default function PreferencesPage() {
  return (
    <PageShell title="Preferências">
      <p className="muted">
        O pupilo é uma inteligência artificial. Você não precisa criar conta, e tudo fica guardado neste navegador, inclusive estas escolhas.
      </p>
      <Preferences />
    </PageShell>
  )
}
