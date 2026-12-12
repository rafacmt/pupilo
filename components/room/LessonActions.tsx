'use client'

import type { AchievementId } from '../../lib/badges'
import { useText } from '../../lib/i18n'
import type { PupilRecord } from '../../lib/pupils'
import { Icon } from '../icons'
import { PupilMenu } from './PupilMenu'
import styles from './Room.module.css'
import { isReview } from './useExam'
import type { useVoice } from './useVoice'

const TEXT = {
  pt: {
    hear: (name: string) => `Ouvir a voz de ${name}`,
    silence: (name: string) => `Silenciar ${name}`,
    test: 'Testar',
    notebook: (n: number) => `Caderno, ${n} ${n === 1 ? 'anotação' : 'anotações'}`,
    closedBook: 'Sem consulta: abre depois que você enviar.',
    notebookTitle: 'Caderno',
  },
  en: {
    hear: (name: string) => `Hear ${name}'s voice`,
    silence: (name: string) => `Mute ${name}`,
    test: 'Test',
    notebook: (n: number) => `Notebook, ${n} ${n === 1 ? 'note' : 'notes'}`,
    closedBook: 'Closed book: opens after you send.',
    notebookTitle: 'Notebook',
  },
}

type Reading = false | { section: string; focus: boolean }

/** The lesson's actions in the pupil's bar: the voice, "Testar", the notebook button and the pupil's menu. */
export function LessonActions({
  pupil,
  save,
  badges,
  voice,
  busy,
  examRunning,
  choosing,
  setChoosing,
  starting,
  setStarting,
  setDoubt,
  setExplained,
  reading,
  setReading,
  counts,
  closedBook,
  search,
  findSource,
}: {
  pupil: PupilRecord
  save: (next: PupilRecord) => void
  badges: AchievementId[]
  voice: ReturnType<typeof useVoice>
  busy: boolean
  examRunning: boolean
  choosing: boolean
  setChoosing: (choosing: boolean) => void
  starting: Partial<PupilRecord> | null
  setStarting: (starting: Partial<PupilRecord> | null) => void
  setDoubt: (doubt: number | null) => void
  setExplained: (explained: number | undefined) => void
  reading: Reading
  setReading: (reading: Reading) => void
  counts: { facts: number; guesses: number }
  closedBook: boolean
  search: boolean
  findSource: (question: string) => void
}) {
  const t = useText(TEXT)
  return (
    <>
      {voice.canSpeak && voice.on && (
        <button
          type="button"
          className={styles.mute}
          onClick={voice.toggleMute}
          aria-pressed={!voice.muted}
          aria-label={voice.muted ? t.hear(pupil.name) : t.silence(pupil.name)}
        >
          <Icon name={voice.muted ? 'muted' : 'volume'} />
        </button>
      )}
      <button
        type="button"
        className={pupil.invited || choosing || starting ? 'quiet' : 'primary'}
        onClick={() => {
          setDoubt(null)
          setExplained(undefined)
          if (isReview(pupil)) setChoosing(true)
          else setStarting({})
        }}
        disabled={busy || examRunning || Boolean(starting) || pupil.archived}
      >
        {t.test}
      </button>
      <button
        type="button"
        className={styles.pill}
        onClick={() => setReading(reading ? false : { section: 'facts', focus: true })}
        aria-expanded={Boolean(reading) && !closedBook}
        aria-label={t.notebook(counts.facts + counts.guesses)}
        disabled={closedBook}
        title={closedBook ? t.closedBook : t.notebookTitle}
      >
        <Icon name="notebook" />
        <b>{counts.facts + counts.guesses}</b>
      </button>
      <PupilMenu
        pupil={pupil}
        badges={badges}
        findSource={search && !closedBook ? () => findSource(pupil.topic) : undefined}
        setClosedBook={(headOnly) => save({ ...pupil, headOnly })}
        printSheet={() => {
          setReading({ section: reading ? reading.section : 'facts', focus: false })
          setTimeout(() => {
            save({ ...pupil, printed: (pupil.printed ?? 0) + 1 })
            print()
          }, 100)
        }}
      />
    </>
  )
}
