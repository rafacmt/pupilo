import Link from 'next/link'
import { AppShell } from '../components/shell/AppShell'
import { Page } from '../components/shell/Page'
import { PupilBook } from '../components/stationery/Stationery'
import styles from './notice.module.css'

export const metadata = { title: 'Página não encontrada · Pupilo' }

/** An address with no page: inside the menu and the one page container, like every other page. */
export default function NotFound() {
  return (
    <AppShell>
      <Page title="Esta página não existe" line="O endereço não leva a nada no Pupilo. Os seus pupilos continuam na prateleira.">
        <div className={styles.inside}>
          <PupilBook className={styles.pupil} />
          <Link className="primary" href="/">
            Ir para a prateleira
          </Link>
        </div>
      </Page>
    </AppShell>
  )
}
