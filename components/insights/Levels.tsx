'use client'

import Link from 'next/link'
import { personalPupils } from '../../lib/examples'
import { useLocale, useText } from '../../lib/i18n'
import { LEVELS, levelOf, TITLES, titleFor } from '../../lib/levels'
import { usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { Icon } from '../icons'
import { Card, Empty } from '../shell/Card'
import { List, ListRow } from '../shell/ListRow'
import { Section } from '../shell/Section'
import { ButtonLink } from '../ui/Button'
import styles from './Levels.module.css'

const TEXT = {
  pt: {
    emptyTitle: 'Nenhum pupilo para mostrar o nível',
    emptyText: 'O nível aparece quando você criar um pupilo. O seu título começa em Monitor.',
    create: 'Criar um pupilo',
    title: 'Níveis e título',
    line: 'O nível é de cada pupilo e vem das provas. O título é seu e vem dos níveis dos seus pupilos, um por assunto.',
    titles: 'Títulos',
    yours: ' · seu título',
    levels: 'Níveis dos pupilos',
    none: 'Nenhum pupilo aqui.',
  },
  en: {
    emptyTitle: 'No pupil to show a level for',
    emptyText: 'A level shows once you create a pupil. Your title starts at Tutor.',
    create: 'Create a pupil',
    title: 'Levels and title',
    line: 'Each pupil has a level, and it comes from its exams. The title is yours, and it comes from your pupils’ levels, one per topic.',
    titles: 'Titles',
    yours: ' · your title',
    levels: 'Pupil levels',
    none: 'No pupil here.',
  },
}

/** "Níveis e título" of Progresso: the user's title among the four, and each pupil at its level. */
export function Levels() {
  const [pupils] = usePupils()
  const locale = useLocale()
  const t = useText(TEXT)
  if (!pupils) return null
  if (!pupils.length)
    return (
      <Empty
        icon={<Icon name="progress" />}
        title={t.emptyTitle}
        text={t.emptyText}
        action={
          <ButtonLink variant="primary" href="/app">
            {t.create}
          </ButtonLink>
        }
      />
    )

  const personal = personalPupils(pupils)
  const { at } = titleFor(pupils)

  return (
    <Section title={t.title} line={t.line}>
      <Card title={t.titles}>
        <List divided>
          {TITLES.map((title, i) => {
            const named = locale === 'pt' ? title : title.en
            return (
              <ListRow
                key={title.name}
                title={
                  <>
                    {named.name}
                    {i === at && <span className={styles.here}>{t.yours}</span>}
                  </>
                }
                line={named.line}
              />
            )
          })}
        </List>
      </Card>
      <Card title={t.levels}>
        <ol className={styles.rows}>
          {LEVELS.map((l, i) => {
            const here = personal.filter((p) => levelOf(p) === i + 1)
            const named = locale === 'pt' ? l : l.en
            return (
              <li key={l.name}>
                <b>
                  <LevelMark level={(i + 1) as 1 | 2 | 3 | 4} label={named.name} showLabel />
                </b>
                <span>{named.line}</span>
                {here.length ? (
                  <ul className={styles.pupils}>
                    {here.map((p) => (
                      <li key={p.id} data-pupil={p.color}>
                        <Link href={`/pupils/${p.id}`}>
                          <i aria-hidden="true" />
                          {p.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="muted small">{t.none}</span>
                )}
              </li>
            )
          })}
        </ol>
      </Card>
    </Section>
  )
}
