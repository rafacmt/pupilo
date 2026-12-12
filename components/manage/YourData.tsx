'use client'

import Link from 'next/link'
import { useText } from '../../lib/i18n'
import { Icon } from '../icons'
import { Section } from '../shell/Section'
import { EraseAll } from './EraseAll'
import styles from './ManagePage.module.css'
import { Transfer } from './Transfer'

const TEXT = {
  pt: {
    title: 'Seus dados',
    line: 'Os pupilos, as conversas, as provas e estas escolhas ficam só neste navegador. Nada fica no servidor do Pupilo.',
    how: 'Como o Pupilo trata seus dados',
  },
  en: {
    title: 'Your data',
    line: "The pupils, the conversations, the exams and these choices stay only in this browser. Nothing is kept on Pupilo's server.",
    how: 'How Pupilo handles your data',
  },
}

/** "Seus dados" in Ajustes: what stays in this browser, then export, import and erase; the full text is on /privacy. */
export function YourData() {
  const t = useText(TEXT)
  return (
    <Section title={t.title} line={t.line}>
      <Transfer>
        <EraseAll />
      </Transfer>
      <div>
        <Link className={`ghost ${styles.action} ${styles.small}`} href="/settings/privacy">
          <Icon name="info" />
          {t.how}
        </Link>
      </div>
    </Section>
  )
}
