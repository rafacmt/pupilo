'use client'

import type { Preferences as Settings } from '../../lib/preferences'
import { usePreferences } from '../../lib/storage'
import { useVoice } from '../room/useVoice'
import styles from './Preferences.module.css'

type Choice<T extends string> = { value: T; label: string }

function Setting<T extends string>({
  name,
  title,
  line,
  choices,
  value,
  choose,
}: {
  name: string
  title: string
  line: string
  choices: Choice<T>[]
  value: T
  choose: (value: T) => void
}) {
  return (
    <fieldset className={styles.setting}>
      <legend>{title}</legend>
      <p className="muted small">{line}</p>
      <div className={styles.choices}>
        {choices.map((c) => (
          <label key={c.value}>
            <input type="radio" name={name} checked={value === c.value} onChange={() => choose(c.value)} />
            {c.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** The settings of this browser. Each says in one line what it changes. */
export function Preferences() {
  const [preferences, set] = usePreferences()
  const voice = useVoice(() => {})
  const choose =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]) =>
      set({ [key]: value })

  return (
    <div className={styles.list}>
      <Setting
        name="voice"
        title="Voz do Pupilo"
        line={
          voice.canSpeak
            ? 'O pupilo fala as respostas em voz alta, com uma voz do seu aparelho.'
            : 'Não há voz em português do Brasil instalada neste aparelho, por isso o pupilo não fala.'
        }
        choices={[
          { value: 'on', label: 'Ligada' },
          { value: 'off', label: 'Desligada' },
        ]}
        value={voice.muted ? 'off' : 'on'}
        choose={(value) => (value === 'off') !== voice.muted && voice.toggleMute()}
      />
      <Setting
        name="motion"
        title="Movimento"
        line="“Reduzir” desliga as animações do pupilo e das telas. “Seguir o Sistema” usa o ajuste do seu aparelho."
        choices={[
          { value: 'system', label: 'Seguir o Sistema' },
          { value: 'reduce', label: 'Reduzir' },
        ]}
        value={preferences.motion}
        choose={choose('motion')}
      />
      <Setting
        name="text"
        title="Tamanho do Texto"
        line="“Maior” aumenta o texto em todas as telas."
        choices={[
          { value: 'normal', label: 'Normal' },
          { value: 'larger', label: 'Maior' },
        ]}
        value={preferences.text}
        choose={choose('text')}
      />
    </div>
  )
}
