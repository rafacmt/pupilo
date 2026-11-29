'use client'

import Link from 'next/link'
import { progressOf } from '../../lib/achievements'
import { LEVELS, levelOf, TITLES, titleFor } from '../../lib/levels'
import { usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { TeacherTitle } from '../achievements/TeacherTitle'
import { Icon } from '../icons'
import { Card, Empty } from '../shell/Card'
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
          <Link className="primary" href="/">
            Criar um pupilo
          </Link>
        }
      />
    )

  const achievements = progressOf(pupils)
  const earned = achievements.filter((a) => a.tier > 0).length
  const { title, next } = titleFor(earned)

  return (
    <>
      <p className="muted small">O nível é de cada pupilo e vem das provas. O título é seu e vem das conquistas.</p>
      <Card title="Seu título">
        <TeacherTitle
          title={`Você é ${title.name}`}
          caption={`${title.line} ${earned} de ${achievements.length} conquistas.`}
          progress={next ? { value: earned, next: next.from, label: `${earned} de ${next.from} conquistas para ${next.name}` } : undefined}
        />
        <ol className={styles.rows}>
          {TITLES.map((t) => (
            <li key={t.name} aria-current={t === title ? 'step' : undefined}>
              <b>{t.name}</b>
              <span>{t.line}</span>
              <span className="small">a partir de {t.from === 1 ? '1 conquista' : `${t.from} conquistas`}</span>
            </li>
          ))}
        </ol>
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
                        <Link href={`/pupils/${p.id}/notebook`}>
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
    </>
  )
}
