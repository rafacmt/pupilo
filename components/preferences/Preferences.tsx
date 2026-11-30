'use client'

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { tap } from '../../lib/haptic'
import { TEXT_SIZES } from '../../lib/preferences'
import { usePreferences } from '../../lib/storage'
import { Icon } from '../icon/Icon'
import { useVoice } from '../room/useVoice'
import styles from './Preferences.module.css'

const THEME = [
  {
    value: 'system',
    label: 'Sistema',
    icon: <Icon name="desktop_windows" />,
  },
  {
    value: 'light',
    label: 'Claro',
    icon: <Icon name="light_mode" />,
  },
  {
    value: 'dark',
    label: 'Escuro',
    icon: <Icon name="dark_mode" />,
  },
] as const

const MOTION = [
  { value: 'system', label: 'Sistema' },
  { value: 'reduce', label: 'Reduzir' },
] as const

/** A pill track with one segment per choice and a background that slides to the chosen one. */
function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string; icon?: ReactNode }[]
  value: T
  onChange: (value: T) => void
}) {
  const seg = useRef<HTMLDivElement>(null)
  const [thumb, setThumb] = useState<CSSProperties>()

  // biome-ignore lint/correctness/useExhaustiveDependencies: the chosen segment changes with the value
  useEffect(() => {
    const group = seg.current
    if (!group) return
    const place = () => {
      const chosen = group.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (chosen) setThumb({ left: chosen.offsetLeft, width: chosen.offsetWidth })
    }
    place()
    const watch = new ResizeObserver(place)
    watch.observe(group)
    return () => watch.disconnect()
  }, [value])

  return (
    <div ref={seg} className={styles.seg}>
      {thumb && <span className={styles.thumb} style={thumb} />}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => {
            tap()
            onChange(o.value)
          }}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className={styles.card}>
    <h2>{title}</h2>
    {children}
  </section>
)

/** The settings of this browser, one card per category. Each says in one line what it changes, and each change applies at once. */
export function Preferences() {
  const [preferences, set] = usePreferences()
  const voice = useVoice(() => {})
  const size = `${TEXT_SIZES[preferences.text]}%`
  const last = TEXT_SIZES.length - 1

  return (
    <div className={styles.list}>
      <Card title="Aparência">
        <fieldset className={styles.setting}>
          <legend className={styles.title}>Tema</legend>
          <p className="muted small">“Sistema” usa o claro ou o escuro conforme o ajuste do seu aparelho.</p>
          <Segmented options={THEME} value={preferences.theme} onChange={(theme) => set({ theme })} />
        </fieldset>

        <fieldset className={styles.setting}>
          <legend className={styles.title}>Tamanho do Texto</legend>
          <div className={styles.head}>
            <p className="muted small">Aumenta o texto em todas as telas.</p>
            <output className={`muted small ${styles.value}`}>{size}</output>
          </div>
          <div className={styles.marked}>
            <input
              type="range"
              className={styles.slider}
              min={0}
              max={last}
              step={1}
              value={preferences.text}
              aria-label="Tamanho do Texto"
              aria-valuetext={size}
              style={{ '--f': preferences.text / last } as CSSProperties}
              onChange={(e) => {
                tap()
                set({ text: Number(e.target.value) })
              }}
            />
            <span className={styles.ticks} aria-hidden="true">
              {TEXT_SIZES.map((s, i) => (
                <i key={s} style={{ '--f': i / last } as CSSProperties} />
              ))}
            </span>
          </div>
        </fieldset>
      </Card>

      <Card title="Movimento">
        <fieldset className={styles.setting}>
          <legend className={styles.title}>Animações</legend>
          <p className="muted small">“Reduzir” desliga as animações do pupilo e das telas. “Sistema” usa o ajuste do seu aparelho.</p>
          <Segmented options={MOTION} value={preferences.motion} onChange={(motion) => set({ motion })} />
        </fieldset>
      </Card>

      <Card title="Som">
        <button
          type="button"
          role="switch"
          aria-checked={voice.canSpeak && !voice.muted}
          disabled={!voice.canSpeak}
          className={styles.toggle}
          onClick={() => {
            tap()
            voice.toggleMute()
          }}
        >
          <span className={styles.setting}>
            <span className={styles.title}>Voz do Pupilo</span>
            <span className="muted small">
              {voice.canSpeak
                ? 'O pupilo fala as respostas em voz alta, com uma voz do seu aparelho.'
                : 'Não há voz em português do Brasil instalada neste aparelho, por isso o pupilo não fala.'}
            </span>
          </span>
          <span className={styles.switch} />
        </button>
      </Card>

      <Card title="Aula">
        <button
          type="button"
          role="switch"
          aria-checked={preferences.drawing}
          className={styles.toggle}
          onClick={() => {
            tap()
            set({ drawing: !preferences.drawing })
          }}
        >
          <span className={styles.setting}>
            <span className={styles.title}>Modo Desenho</span>
            <span className="muted small">Mostra um botão na aula para anexar um desenho à mensagem. O pupilo aprende com o que você explicar.</span>
          </span>
          <span className={styles.switch} />
        </button>
      </Card>

      <Card title="Dev Tools">
        <p className="muted small">Ideias em teste. Podem mudar ou sair sem aviso.</p>
        <button
          type="button"
          role="switch"
          aria-checked={preferences.coverFlow}
          className={styles.toggle}
          onClick={() => {
            tap()
            set({ coverFlow: !preferences.coverFlow })
          }}
        >
          <span className={styles.setting}>
            <span className={styles.title}>Prateleira em Cover Flow</span>
            <span className="muted small">Mostra os pupilos numa fileira que gira em direção ao pupilo escolhido.</span>
          </span>
          <span className={styles.switch} />
        </button>
      </Card>
    </div>
  )
}
