'use client'

import { PupilBook } from '../components/stationery/Stationery'
import { Button } from '../components/ui/Button'
import { usePageTitle, useText } from '../lib/i18n'
import styles from './notice.module.css'

const TEXT = {
  pt: { title: 'Algo deu errado', line: 'A página não carregou. Os seus pupilos continuam guardados neste navegador.', retry: 'Tentar de novo' },
  en: { title: 'Something went wrong', line: "The page didn't load. Your pupils are still kept in this browser.", retry: 'Try again' },
}

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useText(TEXT)
  usePageTitle(t.title)
  return (
    <main className={styles.notice}>
      <PupilBook className={styles.pupil} />
      <h1>{t.title}</h1>
      <p>{t.line}</p>
      <Button variant="primary" onClick={reset}>
        {t.retry}
      </Button>
    </main>
  )
}
