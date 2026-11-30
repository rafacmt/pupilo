import { Privacy } from '../../../components/manage/Privacy'
import { Appearance, DevTools, Study, VoiceSettings } from '../../../components/preferences/Preferences'
import { Page } from '../../../components/shell/Page'
import styles from './page.module.css'

export const metadata = { title: 'Ajustes · Pupilo' }

/** One page, in the groups the old tabs became: appearance, voice and speech, study, privacy and data, then ideas in test. */
export default function SettingsPage() {
  return (
    <Page title="Ajustes" line="O pupilo é uma inteligência artificial. Estas escolhas valem só neste navegador.">
      <div id="aparencia" className={styles.group}>
        <Appearance />
      </div>
      <div id="voz" className={styles.group}>
        <VoiceSettings />
      </div>
      <div id="estudo" className={styles.group}>
        <Study />
      </div>
      <section id="privacidade" className={styles.group} aria-labelledby="privacidade-title">
        <h2 id="privacidade-title">Privacidade e dados</h2>
        <Privacy />
      </section>
      <div id="dev" className={styles.group}>
        <DevTools />
      </div>
    </Page>
  )
}
