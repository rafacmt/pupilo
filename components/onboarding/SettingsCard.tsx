'use client'

import { useText } from '../../lib/i18n'
import { Button, ButtonLink } from '../ui/Button'
import styles from './SettingsCard.module.css'

const TEXT = {
  pt: {
    label: 'Ajustes',
    ask: 'Quer ajustar a voz ou o tamanho do texto?',
    where: 'Fica em Ajustes, em Aparência e em Voz e microfone. Lá você também escolhe ensinar falando.',
    notNow: 'Agora não',
    adjust: 'Ajustar',
  },
  en: {
    label: 'Settings',
    ask: 'Want to adjust the voice or the text size?',
    where: "It's in Settings, under Appearance and Voice and microphone. There you can also choose to teach by speaking.",
    notNow: 'Not now',
    adjust: 'Adjust',
  },
}

/**
 * The settings the first run no longer asks (the pupil's voice, the text size, teaching by speaking), offered once
 * in the lesson. Either button calls `dismiss`; the caller keeps the fact that it was shown.
 */
export function SettingsCard({ dismiss }: { dismiss: () => void }) {
  const t = useText(TEXT)
  return (
    <section className={styles.card} aria-label={t.label}>
      <div>
        <p>{t.ask}</p>
        <p className="muted small">{t.where}</p>
      </div>
      <div className={styles.actions}>
        <Button variant="quiet" onClick={dismiss}>
          {t.notNow}
        </Button>
        <ButtonLink variant="quiet" href="/settings" onClick={dismiss}>
          {t.adjust}
        </ButtonLink>
      </div>
    </section>
  )
}
