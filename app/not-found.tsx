import { AppShell } from '../components/shell/AppShell'
import { Localized } from '../components/shell/Localized'
import { Page } from '../components/shell/Page'
import { PupilBook } from '../components/stationery/Stationery'
import { ButtonLink } from '../components/ui/Button'
import styles from './notice.module.css'

export const metadata = { title: 'Página não encontrada · Pupilo' }

/** An address with no page: inside the menu and the one page container, like every other page. */
export default function NotFound() {
  return (
    <AppShell>
      <Page
        title={{ pt: 'Esta página não existe', en: 'This page does not exist' }}
        line={
          <Localized
            pt="Este endereço não existe. Os seus pupilos continuam na prateleira."
            en="This address does not exist. Your pupils are still on the shelf."
          />
        }
      >
        <div className={styles.inside}>
          <PupilBook className={styles.pupil} />
          <ButtonLink variant="primary" href="/app">
            <Localized pt="Ir para a prateleira" en="Go to the shelf" />
          </ButtonLink>
        </div>
      </Page>
    </AppShell>
  )
}
