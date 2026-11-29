import { Preferences } from '../../../components/preferences/Preferences'

export const metadata = { title: 'Preferências · Pupilo' }

export default function PreferencesPage() {
  return (
    <>
      <p className="muted">Movimento, tamanho do texto e áreas de estudo. Valem só neste navegador.</p>
      <Preferences />
    </>
  )
}
