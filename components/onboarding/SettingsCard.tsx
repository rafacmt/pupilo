import Link from 'next/link'
import styles from './SettingsCard.module.css'

/**
 * The settings the first run no longer asks (the pupil's voice, the text size, teaching by speaking), offered once
 * in the lesson. Either button calls `dismiss`; the caller keeps the fact that it was shown.
 */
export function SettingsCard({ dismiss }: { dismiss: () => void }) {
  return (
    <section className={styles.card} aria-label="Ajustes">
      <div>
        <p>Quer ajustar a voz ou o tamanho do texto?</p>
        <p className="muted small">Fica em Ajustes, em Aparência e em Voz e microfone. Lá você também escolhe ensinar falando.</p>
      </div>
      <div className={styles.actions}>
        <button type="button" className="quiet" onClick={dismiss}>
          Agora não
        </button>
        <Link className="quiet" href="/settings" onClick={dismiss}>
          Ajustar
        </Link>
      </div>
    </section>
  )
}
