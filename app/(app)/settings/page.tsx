import { Preferences } from '../../../components/preferences/Preferences'

export const metadata = { title: 'Preferências · Pupilo' }

export default function PreferencesPage() {
  return (
    <>
      <p className="muted">
        O pupilo é uma inteligência artificial. Tema, movimento, tamanho do texto, áreas de estudo e modo desenho valem só neste navegador.
      </p>
      <Preferences />
    </>
  )
}
