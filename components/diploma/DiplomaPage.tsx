'use client'

import { type ComponentProps, useRef } from 'react'
import { pupilAchievements, sealsOf, titleOf } from '../../lib/achievements'
import { isExample } from '../../lib/examples'
import { useLocale, useText } from '../../lib/i18n'
import { LEVELS, levelOf } from '../../lib/levels'
import type { PupilRecord } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { Diploma } from '../achievements/Diploma'
import { LevelMark } from '../achievements/LevelMark'
import { useStill } from '../pupil/Still'
import { Empty } from '../shell/Card'
import styles from './DiplomaPage.module.css'

const TEXT = {
  pt: {
    notYet: 'O diploma ainda não saiu',
    notYetText: 'O diploma chega quando um pupilo responde as 6 perguntas de uma rodada.',
    yourName: 'Seu nome no diploma (opcional)',
    onlyHere: 'Aparece só nesta folha. Não fica guardado.',
    print: 'Imprimir',
    save: 'Salvar imagem',
    local: 'O diploma é montado neste navegador. Nada é enviado.',
    title: 'Diploma',
    exampleTitle: 'Diploma de exemplo',
    body: (name: string, topic: string) => `${name} é Especialista em ${topic}.`,
    taughtBy: (name: string) => `Ensinado por ${name}.`,
    taughtByOwner: 'Ensinado por quem escreveu este caderno.',
    fact: 'Respondeu as 6 perguntas de uma rodada dos especialistas, usando só o que estava no caderno.',
  },
  en: {
    notYet: 'The diploma is not out yet',
    notYetText: 'The diploma comes when a pupil answers all 6 questions in a round.',
    yourName: 'Your name on the diploma (optional)',
    onlyHere: 'It shows only on this sheet. It is not stored.',
    print: 'Print',
    save: 'Save image',
    local: 'The diploma is put together in this browser. Nothing is sent.',
    title: 'Diploma',
    exampleTitle: 'Example diploma',
    body: (name: string, topic: string) => `${name} is an Expert in ${topic}.`,
    taughtBy: (name: string) => `Taught by ${name}.`,
    taughtByOwner: 'Taught by whoever wrote this notebook.',
    fact: 'Answered all 6 questions in a round from the examiners, using only what was in the notebook.',
  },
}

/** The diploma with the pupil's still in the chosen style, once the still is drawn. */
function PupilDiploma({ pupil, ...props }: Omit<ComponentProps<typeof Diploma>, 'cover'> & { pupil: PupilRecord }) {
  const cover = useStill(pupil, sealsOf(pupil))
  return cover ? <Diploma cover={cover} {...props} /> : null
}

/**
 * The diploma of a pupil at the top level, drawn in this browser. The name the user types is kept only while the
 * page is open: it is never stored and never sent, and printing or saving the image makes no request.
 */
export function DiplomaPage({ id, person, setPerson }: { id: string; person: string; setPerson: (name: string) => void }) {
  const [pupils] = usePupils()
  const locale = useLocale()
  const t = useText(TEXT)
  const sheet = useRef<HTMLCanvasElement>(null)
  const pupil = pupils?.find((p) => p.id === id)
  if (!pupil) return null
  const level = levelOf(pupil)

  if (level < 4)
    return (
      <Empty
        icon={<LevelMark level={level} label={locale === 'pt' ? LEVELS[level - 1].name : LEVELS[level - 1].en.name} />}
        title={t.notYet}
        text={t.notYetText}
      />
    )

  const seals = sealsOf(pupil)
  const labels = new Map(pupilAchievements(pupil, locale).map((p) => [p.id, titleOf(p, locale)]))
  const name = person.trim()

  function save() {
    sheet.current?.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `diploma-${pupil?.name ?? 'pupilo'}.png`
      link.click()
      URL.revokeObjectURL(url)
    })
  }

  return (
    <div className={styles.page}>
      <div className={styles.controls}>
        <label className={styles.field}>
          <span>{t.yourName}</span>
          <input value={person} onChange={(e) => setPerson(e.target.value)} maxLength={40} autoComplete="off" />
          <span className="muted small">{t.onlyHere}</span>
        </label>
        <div className={styles.actions}>
          <button
            type="button"
            className="primary"
            onClick={() => {
              const root = document.documentElement
              root.dataset.print = 'diploma'
              addEventListener('afterprint', () => delete root.dataset.print, { once: true })
              print()
            }}
          >
            {t.print}
          </button>
          <button type="button" className="quiet" onClick={save}>
            {t.save}
          </button>
        </div>
        <p className="muted small">{t.local}</p>
      </div>
      <div className={styles.sheet}>
        <PupilDiploma
          ref={sheet}
          pupil={pupil}
          title={isExample(pupil) ? t.exampleTitle : t.title}
          body={t.body(pupil.name, pupil.topic)}
          taught={name ? t.taughtBy(name) : t.taughtByOwner}
          fact={t.fact}
          seals={seals.map((s) => ({ ...s, label: labels.get(s.id) ?? '' }))}
        />
      </div>
    </div>
  )
}
