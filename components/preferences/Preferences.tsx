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
        title="Voz do pupilo"
        line={
          voice.canSpeak
            ? 'Lê em voz alta o que o pupilo diz na aula, com uma voz instalada neste aparelho.'
            : 'Este navegador não tem uma voz em português do Brasil neste aparelho, então o pupilo não fala.'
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
        line="Reduzir deixa paradas as animações do pupilo e das telas. Seguir o sistema usa o ajuste do seu aparelho."
        choices={[
          { value: 'system', label: 'Seguir o sistema' },
          { value: 'reduce', label: 'Reduzir' },
        ]}
        value={preferences.motion}
        choose={choose('motion')}
      />
      <Setting
        name="text"
        title="Tamanho do texto"
        line="Maior aumenta o texto de todas as telas neste navegador."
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
