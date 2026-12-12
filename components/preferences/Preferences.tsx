'use client'

import { useLocale, useText } from '../../lib/i18n'
import { type Preferences as Settings, TEXT_SIZES } from '../../lib/preferences'
import { AREAS } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { useVoice } from '../room/useVoice'
import { Section } from '../shell/Section'
import styles from './Preferences.module.css'

type Choice<T extends string> = { value: T; label: string; lang?: string }

const TEXT = {
  pt: {
    appearance: 'Aparência',
    language: 'Idioma',
    languageLine: 'O idioma de todas as telas neste navegador.',
    theme: 'Tema',
    themeLine: 'Sistema segue o tema do aparelho.',
    system: 'Sistema',
    light: 'Claro',
    dark: 'Escuro',
    contrast: 'Contraste',
    contrastLine: 'Alto escurece, no tema claro, o texto desativado e as linhas mais fracas.',
    normal: 'Normal',
    high: 'Alto',
    pupilStyle: 'Estilo do pupilo',
    pupilStyleLine: 'Muda o desenho de todos os pupilos.',
    drawn: 'Isométrico 3D',
    textSize: 'Tamanho do texto',
    textSizeLine: 'Aumenta o texto de todas as telas neste navegador.',
    motion: 'Movimento',
    motionLine: 'Reduzir para as animações.',
    followSystem: 'Seguir o sistema',
    reduce: 'Reduzir',
    study: 'Estudo',
    areas: 'O que você quer estudar?',
    areasLine: 'Os assuntos sugeridos ao criar um pupilo vêm das áreas escolhidas. Pode ser mais de uma, ou nenhuma.',
    drawing: 'Modo desenho',
    drawingLine: 'Mostra na aula um botão para desenhar. O pupilo pode perguntar o que é uma parte do desenho que você não explicou.',
    on: 'Ligado',
    off: 'Desligado',
    experimental: 'Em teste',
    coverFlow: 'Prateleira giratória',
    coverFlowLine: 'Em teste. Mostra os pupilos numa fileira que gira.',
    onF: 'Ligada',
    offF: 'Desligada',
    voiceTitle: 'Voz e microfone',
    voice: 'Voz do pupilo',
    voiceLine: 'Lê em voz alta o que o pupilo diz na aula, com uma voz instalada neste aparelho.',
    noVoice: 'Este navegador não tem uma voz em português do Brasil neste aparelho, então o pupilo não fala.',
    teach: 'Como você prefere ensinar?',
    teachLine: 'Falando deixa o microfone em destaque. Dá para digitar do mesmo jeito.',
    speaking: 'Falando',
    writing: 'Escrevendo',
  },
  en: {
    appearance: 'Appearance',
    language: 'Language',
    languageLine: 'The language of every screen in this browser.',
    theme: 'Theme',
    themeLine: 'System follows the theme of the device.',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    contrast: 'Contrast',
    contrastLine: 'High darkens disabled text and the faintest lines in the light theme.',
    normal: 'Normal',
    high: 'High',
    pupilStyle: 'Pupil style',
    pupilStyleLine: 'Changes the drawing of every pupil.',
    drawn: 'Isometric 3D',
    textSize: 'Text size',
    textSizeLine: 'Makes the text bigger on every screen in this browser.',
    motion: 'Motion',
    motionLine: 'Reduce it for the animations.',
    followSystem: 'Follow the system',
    reduce: 'Reduce',
    study: 'Study',
    areas: 'What do you want to study?',
    areasLine: 'The topics suggested when you create a pupil come from the areas you choose. It can be more than one, or none.',
    drawing: 'Drawing mode',
    drawingLine: "Shows a drawing button in the lesson. The pupil may ask what a part of the drawing you didn't explain is.",
    on: 'On',
    off: 'Off',
    experimental: 'Experimental',
    coverFlow: 'Turning shelf',
    coverFlowLine: 'Experimental. Shows the pupils in a row that turns.',
    onF: 'On',
    offF: 'Off',
    voiceTitle: 'Voice and microphone',
    voice: "Pupil's voice",
    voiceLine: 'Reads aloud what the pupil says in the lesson, with a voice installed on this device.',
    noVoice: "This browser has no English voice on this device, so the pupil doesn't speak.",
    teach: 'How do you prefer to teach?',
    teachLine: 'Speaking puts the microphone up front. You can still type.',
    speaking: 'Speaking',
    writing: 'Writing',
  },
}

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
          <label key={c.value} lang={c.lang}>
            <input type="radio" name={name} checked={value === c.value} onChange={() => choose(c.value)} />
            {c.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** The appearance: language, theme, contrast, the pupil's style, text size and motion. */
export function Appearance() {
  const [preferences, set] = usePreferences()
  const t = useText(TEXT)
  const locale = useLocale()
  const choose =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]) =>
      set({ [key]: value })

  return (
    <Section title={t.appearance}>
      <div className={styles.list}>
        <Setting
          name="locale"
          title={t.language}
          line={t.languageLine}
          choices={[
            { value: 'pt', label: 'Português', lang: 'pt-BR' },
            { value: 'en', label: 'English', lang: 'en' },
          ]}
          value={locale}
          choose={(value) => set({ locale: value })}
        />
        <Setting
          name="theme"
          title={t.theme}
          line={t.themeLine}
          choices={[
            { value: 'system', label: t.system },
            { value: 'light', label: t.light },
            { value: 'dark', label: t.dark },
          ]}
          value={preferences.theme}
          choose={choose('theme')}
        />
        <Setting
          name="contrast"
          title={t.contrast}
          line={t.contrastLine}
          choices={[
            { value: 'normal', label: t.normal },
            { value: 'high', label: t.high },
          ]}
          value={preferences.contrast}
          choose={choose('contrast')}
        />
        <Setting
          name="pupilStyle"
          title={t.pupilStyle}
          line={t.pupilStyleLine}
          choices={[
            { value: 'drawn', label: t.drawn },
            { value: '3d', label: '3D' },
          ]}
          value={preferences.pupilStyle}
          choose={choose('pupilStyle')}
        />
        <Setting
          name="text"
          title={t.textSize}
          line={t.textSizeLine}
          choices={TEXT_SIZES.map((size, i) => ({ value: String(i), label: `${size}%` }))}
          value={String(preferences.text)}
          choose={(value) => set({ text: Number(value) })}
        />
        <Setting
          name="motion"
          title={t.motion}
          line={t.motionLine}
          choices={[
            { value: 'system', label: t.followSystem },
            { value: 'reduce', label: t.reduce },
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
  const t = useText(TEXT)
  const locale = useLocale()

  return (
    <Section title={t.study}>
      <div className={styles.list}>
        <fieldset className={styles.setting}>
          <legend>{t.areas}</legend>
          <p className="muted small">{t.areasLine}</p>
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
                {locale === 'pt' ? a.label : a.en}
              </label>
            ))}
          </div>
        </fieldset>
        <Setting
          name="drawing"
          title={t.drawing}
          line={t.drawingLine}
          choices={[
            { value: 'on', label: t.on },
            { value: 'off', label: t.off },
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
  const t = useText(TEXT)

  return (
    <Section title={t.experimental}>
      <Setting
        name="turningShelf"
        title={t.coverFlow}
        line={t.coverFlowLine}
        choices={[
          { value: 'on', label: t.onF },
          { value: 'off', label: t.offF },
        ]}
        value={preferences.turningShelf ? 'on' : 'off'}
        choose={(value) => set({ turningShelf: value === 'on' })}
      />
    </Section>
  )
}

/** The pupil's voice and, where the browser can listen, whether the user teaches by speaking or writing. */
export function VoiceSettings() {
  const [preferences, set] = usePreferences()
  const voice = useVoice(() => {})
  const t = useText(TEXT)

  return (
    <Section title={t.voiceTitle}>
      <div className={styles.list}>
        <Setting
          name="voice"
          title={t.voice}
          line={voice.canSpeak ? t.voiceLine : t.noVoice}
          choices={[
            { value: 'on', label: t.onF },
            { value: 'off', label: t.offF },
          ]}
          value={voice.on ? 'on' : 'off'}
          choose={(value) => (value === 'on') !== voice.on && voice.toggleOn()}
        />
        {voice.canListen && (
          <Setting
            name="teach"
            title={t.teach}
            line={t.teachLine}
            choices={[
              { value: 'speaking', label: t.speaking },
              { value: 'writing', label: t.writing },
            ]}
            value={preferences.teach}
            choose={(teach) => set({ teach })}
          />
        )}
      </div>
    </Section>
  )
}
