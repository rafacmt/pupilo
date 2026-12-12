'use client'

import { useText } from '../../lib/i18n'
import { Section } from '../shell/Section'
import { ButtonLink } from '../ui/Button'
import { EraseAll } from './EraseAll'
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
      <Transfer />
      <EraseAll />
      <div>
        <ButtonLink variant="quiet" href="/settings/privacy">
          {t.how}
        </ButtonLink>
      </div>
    </Section>
  )
}
