'use client'

import Link from 'next/link'
import { usePageTitle, useText } from '../../lib/i18n'
import { LanguageToggle } from '../shell/Corner'
import { PupilFront } from '../stationery/Stationery'
import { ButtonLink } from '../ui/Button'
import styles from './Document.module.css'
import type { Doc } from './documents'

const NAV = {
  pt: { label: 'Páginas', pricing: 'Preços', terms: 'Termos de uso', privacy: 'Privacidade', demo: 'Demo' },
  en: { label: 'Pages', pricing: 'Pricing', terms: 'Terms of use', privacy: 'Privacy', demo: 'Demo' },
}

/** A public page of plain text in the language in use. */
export function Document({ doc }: { doc: { pt: Doc; en: Doc } }) {
  const t = useText(doc)
  const nav = useText(NAV)
  usePageTitle(t.title)

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link className={styles.brand} href="/">
          <PupilFront />
          Pupilo
        </Link>
        <LanguageToggle />
      </header>

      <main className={styles.text}>
        <h1>{t.title}</h1>
        <p className="muted small">{t.updated}</p>
        <p className={styles.notice}>{t.notice}</p>
        {t.intro.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {t.actions && (
          <div className={styles.actions}>
            {t.actions.map(({ href, label }, i) => (
              <ButtonLink key={href} href={href} variant={i === 0 ? 'primary' : 'quiet'}>
                {label}
              </ButtonLink>
            ))}
          </div>
        )}

        {t.plans && (
          <ul className={styles.plans}>
            {t.plans.map((plan) => (
              <li key={plan.name}>
                <h2>{plan.name}</h2>
                <p className={styles.price}>{plan.price}</p>
                <p className="muted">{plan.who}</p>
                <ul>
                  {plan.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}

        {t.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.text.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </section>
        ))}
      </main>

      <footer className={styles.foot}>
        <nav aria-label={nav.label}>
          <Link href="/app">{nav.demo}</Link>
          <Link href="/precos">{nav.pricing}</Link>
          <Link href="/termos">{nav.terms}</Link>
          <Link href="/privacidade">{nav.privacy}</Link>
        </nav>
      </footer>
    </div>
  )
}
