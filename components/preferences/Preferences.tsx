'use client'

import { type CSSProperties, type KeyboardEvent, useId, useRef } from 'react'
import { useLocale, useText } from '../../lib/i18n'
import { type Preferences as Settings, TEXT_SIZES } from '../../lib/preferences'
import { AREAS } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { Icon } from '../icons'
import { useVoice } from '../room/useVoice'
import { Flag } from '../shell/Corner'
import menu from '../shell/Menu.module.css'
import { Section } from '../shell/Section'
import styles from './Preferences.module.css'

type Choice<T extends string> = { value: T; label: string }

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
    textSize: 'Tamanho do texto',
    textSizeLine: 'Aumenta o texto de todas as telas neste navegador.',
    motion: 'Reduzir movimento',
    motionLine: 'Quando ativado, reduz as animações em todas as telas.',
    accessibility: 'Acessibilidade',
    portuguese: 'Português (Brasil)',
    english: 'English (United States)',
    spanish: 'Español (em breve)',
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
    sounds: 'Som',
    soundsLine:
      'Um som curto quando o pupilo anota um fato, quando responde na prova, numa medalha ou insígnia e no diploma. Fica em silêncio com o pupilo sem som na aula e com o movimento reduzido.',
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
    textSize: 'Text size',
    textSizeLine: 'Makes the text bigger on every screen in this browser.',
    motion: 'Reduce motion',
    motionLine: 'When on, reduces the animations on every screen.',
    accessibility: 'Accessibility',
    portuguese: 'Português (Brasil)',
    english: 'English (United States)',
    spanish: 'Español (coming soon)',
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
    sounds: 'Sound',
    soundsLine:
      'A short sound when the pupil notes a fact, when it answers in an exam, for a medal or badge and for the diploma. Silent while the pupil is muted in the lesson and with reduced motion.',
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
          <label key={c.value}>
            <input type="radio" name={name} checked={value === c.value} onChange={() => choose(c.value)} />
            {c.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** A single choice among a few, as a segmented control: one pill slides to the chosen segment, all segments as wide. */
function Segmented<T extends string>({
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
  const at = choices.findIndex((c) => c.value === value)
  return (
    <fieldset className={styles.setting}>
      <legend>{title}</legend>
      <p className="muted small">{line}</p>
      <div className={styles.segmented} style={{ '--count': choices.length, '--at': at } as CSSProperties}>
        <span className={styles.thumb} aria-hidden="true" />
        {choices.map((c) => (
          <label key={c.value} className={styles.segment}>
            <input className={styles.choice} type="radio" name={name} checked={value === c.value} onChange={() => choose(c.value)} />
            {c.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** A value from a few fixed points, as a slider whose thumb stops only on them, with a tick under each and the value just above its right end. */
function Steps({ title, line, points, value, choose }: { title: string; line: string; points: string[]; value: number; choose: (value: number) => void }) {
  const id = useId()
  return (
    <div className={styles.setting}>
      <label htmlFor={id} className={styles.title}>
        {title}
      </label>
      <p className="muted small">{line}</p>
      <div className={styles.slider} style={{ '--fill': value / (points.length - 1) } as CSSProperties}>
        <output htmlFor={id} className={styles.value}>
          {points[value]}
        </output>
        <input
          id={id}
          className={styles.range}
          type="range"
          min={0}
          max={points.length - 1}
          step={1}
          value={value}
          aria-valuetext={points[value]}
          onChange={(e) => choose(Number(e.target.value))}
        />
        <span className={styles.ticks} aria-hidden="true">
          {points.map((p, i) => (
            <span key={p} style={{ '--f': i / (points.length - 1) } as CSSProperties} />
          ))}
        </span>
      </div>
    </div>
  )
}

/** A setting turned on or off at once: the whole row is the switch, its title on the left and the track on the right. */
function Switch({ title, line, on, toggle }: { title: string; line: string; on: boolean; toggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={styles.switchRow} onClick={toggle}>
      <span className={styles.switchText}>
        <span className={styles.title}>{title}</span>
        <span className="muted small">{line}</span>
      </span>
      <span className={styles.switch} aria-hidden="true" />
    </button>
  )
}

type Language = { value: 'pt' | 'en' | 'es'; label: string; lang: string; soon?: boolean }

/**
 * The language, as a dropdown: the flag and name of the one in use, opening the list with a check on it. A language
 * marked `soon` shows, disabled, before it can be chosen. Arrow keys move between them; Escape or a click outside closes it.
 */
function LanguagePicker({
  title,
  line,
  languages,
  value,
  choose,
}: {
  title: string
  line: string
  languages: Language[]
  value: string
  choose: (value: 'pt' | 'en') => void
}) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const current = languages.find((l) => l.value === value) ?? languages[0]
  const place = (open: boolean) => {
    const button = trigger.current
    const el = list.current
    if (!open || !button || !el) return
    const box = button.getBoundingClientRect()
    el.style.top = `${box.bottom + 4}px`
    el.style.left = `${box.left}px`
    el.style.minWidth = `${box.width}px`
    el.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()
  }
  const keys = (event: KeyboardEvent) => {
    const all = [...(list.current?.querySelectorAll<HTMLElement>('[role=option]:not(:disabled)') ?? [])]
    const i = all.indexOf(document.activeElement as HTMLElement)
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    all[(to + all.length) % all.length]?.focus()
  }
  return (
    <div className={styles.setting}>
      <span className={styles.title} id={`${id}-title`}>
        {title}
      </span>
      <p className="muted small">{line}</p>
      <button ref={trigger} type="button" className={styles.picker} aria-haspopup="listbox" aria-labelledby={`${id}-title ${id}-value`} popoverTarget={id}>
        <Flag locale={current.value} className={styles.pickerFlag} />
        <span id={`${id}-value`} lang={current.lang}>
          {current.label}
        </span>
        <Icon name="chevronDown" className={styles.pickerChevron} />
      </button>
      <div
        ref={list}
        id={id}
        popover="auto"
        role="listbox"
        aria-labelledby={`${id}-title`}
        className={`${menu.menu} ${styles.pickerList}`}
        onToggle={(event) => place(event.newState === 'open')}
        onKeyDown={keys}
      >
        {languages.map((l) => (
          <button
            key={l.value}
            type="button"
            role="option"
            lang={l.lang}
            aria-selected={l.value === value}
            disabled={l.soon}
            onClick={() => {
              if (l.value !== 'es') choose(l.value)
              list.current?.hidePopover()
              trigger.current?.focus()
            }}
          >
            <Flag locale={l.value} className={styles.pickerFlag} />
            <span className={styles.pickerLabel}>{l.label}</span>
            {l.value === value && <Icon name="check" />}
          </button>
        ))}
      </div>
    </div>
  )
}

/** The appearance: language, theme and text size. The pupil's style stays the drawn notebook; the choice is not shown. */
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
        <LanguagePicker
          title={t.language}
          line={t.languageLine}
          languages={[
            { value: 'pt', label: t.portuguese, lang: 'pt-BR' },
            { value: 'en', label: t.english, lang: 'en' },
            { value: 'es', label: t.spanish, lang: 'es', soon: true },
          ]}
          value={locale}
          choose={(value) => set({ locale: value })}
        />
        <Segmented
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
        <Steps
          title={t.textSize}
          line={t.textSizeLine}
          points={TEXT_SIZES.map((size) => `${size}%`)}
          value={preferences.text}
          choose={(text) => set({ text })}
        />
      </div>
    </Section>
  )
}

/** Accessibility: reduced motion, over the system's own setting. */
export function Accessibility() {
  const [preferences, set] = usePreferences()
  const t = useText(TEXT)
  return (
    <Section title={t.accessibility}>
      <div className={styles.list}>
        <Switch
          title={t.motion}
          line={t.motionLine}
          on={preferences.motion === 'reduce'}
          toggle={() => set({ motion: preferences.motion === 'reduce' ? 'system' : 'reduce' })}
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

/** The pupil's voice and the sounds. Teaching by speaking stays a preference but is not shown. */
export function VoiceSettings() {
  const [preferences, set] = usePreferences()
  const voice = useVoice(() => {})
  const t = useText(TEXT)

  return (
    <Section title={t.voiceTitle}>
      <div className={styles.list}>
        <Switch title={t.voice} line={voice.canSpeak ? t.voiceLine : t.noVoice} on={voice.on} toggle={voice.toggleOn} />
        <Switch title={t.sounds} line={t.soundsLine} on={preferences.sounds} toggle={() => set({ sounds: !preferences.sounds })} />
      </div>
    </Section>
  )
}
