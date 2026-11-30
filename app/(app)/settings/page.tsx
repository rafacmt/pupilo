import { YourData } from '../../../components/manage/YourData'
import { Appearance, DevTools, Study, VoiceSettings } from '../../../components/preferences/Preferences'
import { Page } from '../../../components/shell/Page'
import styles from './page.module.css'

export const metadata = { title: 'Ajustes · Pupilo' }

/** One page, in the groups the old tabs became: appearance, voice and speech, study, the user's data, then ideas in test. */
export default function SettingsPage() {
  return (
    <Page title="Ajustes" line="Valem só neste navegador.">
      <div id="aparencia" className={styles.group}>
        <Appearance />
      </div>
      <div id="voz" className={styles.group}>
        <VoiceSettings />
      </div>
      <div id="estudo" className={styles.group}>
        <Study />
      </div>
      <div id="dados" className={styles.group}>
        <YourData />
      </div>
      <div id="dev" className={styles.group}>
        <DevTools />
      </div>
    </Page>
  )
}
