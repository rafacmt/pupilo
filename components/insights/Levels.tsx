'use client'

import Link from 'next/link'
import { LEVELS, levelOf, TITLES, titleFor } from '../../lib/levels'
import { usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { Icon } from '../icons'
import { Card, Empty } from '../shell/Card'
import { List, ListRow } from '../shell/ListRow'
import { Section } from '../shell/Section'
import styles from './Levels.module.css'

/** "Níveis e título" of Progresso: the user's title among the four, and each pupil at its level. */
export function Levels() {
  const [pupils] = usePupils()
  if (!pupils) return null
  if (!pupils.length)
    return (
      <Empty
        icon={<Icon name="progress" />}
        title="Nenhum pupilo para mostrar o nível"
        text="O nível aparece quando você criar um pupilo. O seu título começa em Monitor."
        action={
          <Link className="primary" href="/app">
            Criar um pupilo
          </Link>
        }
      />
    )

  const { title } = titleFor(pupils)

  return (
    <Section title="Níveis e título" line="O nível é de cada pupilo e vem das provas. O título é seu e vem dos níveis dos seus pupilos, um por assunto.">
      <Card title="Títulos">
        <List divided>
          {TITLES.map((t) => (
            <ListRow
              key={t.name}
              title={
                <>
                  {t.name}
                  {t === title && <span className={styles.here}> · seu título</span>}
                </>
              }
              line={t.line}
            />
          ))}
        </List>
      </Card>
      <Card title="Níveis dos pupilos">
        <ol className={styles.rows}>
          {LEVELS.map((l, i) => {
            const here = pupils.filter((p) => levelOf(p) === i + 1)
            return (
              <li key={l.name}>
                <b>
                  <LevelMark level={(i + 1) as 1 | 2 | 3 | 4} label={l.name} showLabel />
                </b>
                <span>{l.line}</span>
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
                  <span className="muted small">Nenhum pupilo aqui.</span>
                )}
              </li>
            )
          })}
        </ol>
      </Card>
    </Section>
  )
}
