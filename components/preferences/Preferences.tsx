'use client'

import { type Preferences as Settings, TEXT_SIZES } from '../../lib/preferences'
import { AREAS } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { useVoice } from '../room/useVoice'
import { Section } from '../shell/Section'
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

/** The appearance: theme, the pupil's style, text size and motion. */
export function Appearance() {
  const [preferences, set] = usePreferences()
  const choose =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]) =>
      set({ [key]: value })

  return (
    <Section title="Aparência">
      <div className={styles.list}>
        <Setting
          name="theme"
          title="Tema"
          line="Sistema usa o claro ou o escuro conforme o ajuste do seu aparelho."
          choices={[
            { value: 'system', label: 'Sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Escuro' },
          ]}
          value={preferences.theme}
          choose={choose('theme')}
        />
        <Setting
          name="pupilStyle"
          title="Estilo do pupilo"
          line="Muda o desenho de todos os pupilos neste navegador. O caderno, as provas e as conquistas continuam os mesmos."
          choices={[
            { value: '3d', label: '3D' },
            { value: 'drawn', label: 'Desenhado' },
          ]}
          value={preferences.pupilStyle}
          choose={choose('pupilStyle')}
        />
        <Setting
          name="text"
          title="Tamanho do texto"
          line="Aumenta o texto de todas as telas neste navegador."
          choices={TEXT_SIZES.map((size, i) => ({ value: String(i), label: `${size}%` }))}
          value={String(preferences.text)}
          choose={(value) => set({ text: Number(value) })}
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
      </div>
    </Section>
  )
}

/** The study areas that pick the suggested topics, and "Modo desenho". */
export function Study() {
  const [preferences, set] = usePreferences()

  return (
    <Section title="Estudo">
      <div className={styles.list}>
        <fieldset className={styles.setting}>
          <legend>O que você quer estudar?</legend>
          <p className="muted small">Os assuntos sugeridos ao criar um pupilo vêm das áreas escolhidas. Pode ser mais de uma, ou nenhuma.</p>
          <div className={styles.choices}>
            {AREAS.map((a) => (
              <label key={a.value}>
                <input
                  type="checkbox"
                  checked={preferences.areas.includes(a.value)}
                  onChange={() =>
                    set({ areas: preferences.areas.includes(a.value) ? preferences.areas.filter((x) => x !== a.value) : [...preferences.areas, a.value] })
                  }
                />
                {a.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Setting
          name="drawing"
          title="Modo desenho"
          line="Mostra na aula um botão para anexar um desenho à mensagem. O pupilo aprende só com o que você explicar; do desenho, ele pode perguntar o que é uma parte que o texto não explicou."
          choices={[
            { value: 'on', label: 'Ligado' },
            { value: 'off', label: 'Desligado' },
          ]}
          value={preferences.drawing ? 'on' : 'off'}
          choose={(value) => set({ drawing: value === 'on' })}
        />
      </div>
    </Section>
  )
}

/** Ideas in test, which may change or go. */
export function DevTools() {
  const [preferences, set] = usePreferences()

  return (
    <Section title="Dev Tools">
      <Setting
        name="coverFlow"
        title="Prateleira em cover flow"
        line="Ideias em teste, que podem mudar ou sair sem aviso. Mostra os pupilos numa fileira que gira em direção ao pupilo escolhido."
        choices={[
          { value: 'on', label: 'Ligada' },
          { value: 'off', label: 'Desligada' },
        ]}
        value={preferences.coverFlow ? 'on' : 'off'}
        choose={(value) => set({ coverFlow: value === 'on' })}
      />
    </Section>
  )
}

/** The pupil's voice and, where the browser can listen, whether the user teaches by speaking or writing. */
export function VoiceSettings() {
  const [preferences, set] = usePreferences()
  const voice = useVoice(() => {})

  return (
    <Section title="Voz e fala">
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
          value={voice.on ? 'on' : 'off'}
          choose={(value) => (value === 'on') !== voice.on && voice.toggleOn()}
        />
        {voice.canListen && (
          <Setting
            name="teach"
            title="Como você prefere ensinar?"
            line="Com Falando, o microfone é o botão principal quando você ensina. O campo de texto continua lá."
            choices={[
              { value: 'speaking', label: 'Falando' },
              { value: 'writing', label: 'Escrevendo' },
            ]}
            value={preferences.teach}
            choose={(teach) => set({ teach })}
          />
        )}
      </div>
    </Section>
  )
}
