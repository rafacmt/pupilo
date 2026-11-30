'use client'

import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { tap } from '../../lib/haptic'
import { TEXT_SIZES } from '../../lib/preferences'
import { usePreferences } from '../../lib/storage'
import { useVoice } from '../room/useVoice'
import styles from './Preferences.module.css'

const MOTION = [
  { value: 'system', label: 'Seguir o Sistema' },
  { value: 'reduce', label: 'Reduzir' },
] as const

/** The settings of this browser. Each says in one line what it changes, and each change applies at once. */
export function Preferences() {
  const [preferences, set] = usePreferences()
  const voice = useVoice(() => {})
  const size = `${TEXT_SIZES[preferences.text]}%`
  const last = TEXT_SIZES.length - 1
  const seg = useRef<HTMLDivElement>(null)
  const [thumb, setThumb] = useState<CSSProperties>()

  // biome-ignore lint/correctness/useExhaustiveDependencies: the chosen segment changes with the motion preference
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
  }, [preferences.motion])

  return (
    <div className={styles.list}>
      <button
        type="button"
        role="switch"
        aria-checked={voice.canSpeak && !voice.muted}
        disabled={!voice.canSpeak}
        className={styles.voice}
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

      <fieldset className={styles.setting}>
        <legend className={styles.title}>Movimento</legend>
        <p className="muted small">“Reduzir” desliga as animações do pupilo e das telas. “Seguir o Sistema” usa o ajuste do seu aparelho.</p>
        <div ref={seg} className={styles.seg}>
          {thumb && <span className={styles.thumb} style={thumb} />}
          {MOTION.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={preferences.motion === m.value}
              onClick={() => {
                tap()
                set({ motion: m.value })
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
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
    </div>
  )
}
