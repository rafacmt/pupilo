import { VoiceSettings } from '../../../../components/preferences/Preferences'

export const metadata = { title: 'Voz · Pupilo' }

export default function VoicePage() {
  return (
    <>
      <p className="muted">A voz que lê o que o pupilo diz e o jeito de ensinar, falando ou escrevendo.</p>
      <VoiceSettings />
    </>
  )
}
