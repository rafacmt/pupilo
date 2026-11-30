import { Achievements, Overview } from '../../../components/insights/Insights'
import { Levels } from '../../../components/insights/Levels'
import { Page } from '../../../components/shell/Page'
import styles from './page.module.css'

export const metadata = { title: 'Progresso · Pupilo' }

/** One page, in three sections the menu's old tabs became: the user as a teacher, the medals, the levels and title. */
export default function ProgressPage() {
  return (
    <Page title="Progresso" wide>
      <section id="professor" className={styles.section} aria-labelledby="professor-title">
        <h2 id="professor-title">Você como professor</h2>
        <Overview />
      </section>
      {/* The medals' panel draws its own "Conquistas" heading. */}
      <div id="conquistas" className={styles.section}>
        <Achievements />
      </div>
      <section id="niveis" className={styles.section} aria-labelledby="niveis-title">
        <h2 id="niveis-title">Níveis e título</h2>
        <Levels />
      </section>
    </Page>
  )
}
