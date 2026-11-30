'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { useText } from '../../lib/i18n'
import type { PupilRecord } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { Icon } from '../icons'
import { PupilAvatar } from '../pupil/Still'
import { CreatePupil } from '../shelf/CreatePupil'
import { PupilFront, Stationery, type StationeryName } from '../stationery/Stationery'
import styles from './AppShell.module.css'
import { LanguageToggle, ThemeToggle } from './Corner'
import { List, ListRow } from './ListRow'

const TEXT = {
  pt: {
    shelf: 'Prateleira',
    progress: 'Progresso',
    class: 'Turma',
    help: 'Como funciona',
    settings: 'Ajustes',
    doubts: (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`),
    skip: 'Pular para o conteúdo',
    main: 'Principal',
    expand: 'Expandir menu',
    collapse: 'Recolher menu',
    create: 'Novo pupilo',
    pupils: 'Pupilos',
    privacy: 'Privacidade',
    close: 'Fechar',
  },
  en: {
    shelf: 'Shelf',
    progress: 'Progress',
    class: 'Class',
    help: 'How it works',
    settings: 'Settings',
    doubts: (n: number) => (n === 1 ? '1 open question' : `${n} open questions`),
    skip: 'Skip to content',
    main: 'Main',
    expand: 'Expand menu',
    collapse: 'Collapse menu',
    create: 'New pupil',
    pupils: 'Pupils',
    privacy: 'Privacy',
    close: 'Close',
  },
}

type Section = { href: string; label: 'shelf' | 'progress' | 'class' | 'help' | 'settings'; figure: StationeryName }

const SHELF: Section = { href: '/app', label: 'shelf', figure: 'cards' }
const PROGRESS: Section = { href: '/progress', label: 'progress', figure: 'report' }
const CLASS: Section = { href: '/teacher', label: 'class', figure: 'slate' }
const HELP: Section = { href: '/about', label: 'help', figure: 'guide' }
const SETTINGS: Section = { href: '/settings', label: 'settings', figure: 'eraser' }

const LessonRail = createContext<(on: boolean) => void>(() => {})

/** Collapses the menu to its rail while the lesson's notebook panel is open below 1280px, leaving the stored choice as it is. */
export function useLessonRail(open: boolean) {
  const set = useContext(LessonRail)
  useEffect(() => {
    set(open && matchMedia('(min-width: 900px) and (max-width: 1279px)').matches)
    return () => set(false)
  }, [open, set])
}

/** `page` on the link to this very URL, `true` on the row of the section it belongs to. */
function current(path: string, href: string) {
  if (path === href) return 'page'
  return path.startsWith(`${href}/`) ? 'true' : undefined
}

/** One pupil in the menu, like a conversation in a chat app: its cover, its name and its open doubts. */
function PupilRow({ pupil, path }: { pupil: PupilRecord; path: string }) {
  const href = `/pupils/${pupil.id}`
  const t = useText(TEXT)
  return (
    <ListRow
      href={href}
      current={path === href}
      leading={
        <span className={styles.cover} data-pupil={pupil.color} aria-hidden="true">
          <PupilAvatar pupil={pupil} />
        </span>
      }
      title={
        <>
          <span className={styles.label}>{pupil.name}</span>
          <span className={styles.hidden}>, {pupil.topic}</span>
        </>
      }
      trailing={
        pupil.doubts.length > 0 && (
          <span className={styles.count}>
            <span aria-hidden="true">{pupil.doubts.length}</span>
            <span className={styles.hidden}>, {t.doubts(pupil.doubts.length)}</span>
          </span>
        )
      }
    />
  )
}

/**
 * The frame of every page but the first run and the landing at /, laid out like a chat app's sidebar from 900px up: "Novo
 * pupilo" and the few places at the top, the pupils as the long list, and Ajustes and the help at the bottom. Below
 * 900px it is a floating bar of Prateleira, Pupilos (a sheet with the list), Progresso and Ajustes. The button beside
 * "Pupilo", or Cmd+\ and Ctrl+\, collapses the sidebar to a rail of icons and opens it again, kept in the preferences.
 * It draws nothing until the records are read, and on /app it leaves the screen to the first run while there is no pupil.
 * Hidden when printing.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const [pupils, update] = usePupils()
  const [creating, setCreating] = useState(false)
  const t = useText(TEXT)
  const sheet = useRef<HTMLDialogElement>(null)
  const section = path.split('/')[1]
  const entered = useRef(section)
  const [preferences, setPreferences] = usePreferences()
  const [lessonRail, setLessonRail] = useState(false)
  const rail = preferences.sidebar === 'rail' || lessonRail
  const toggle = () => {
    setLessonRail(false)
    setPreferences({ sidebar: rail ? 'open' : 'rail' })
  }

  useEffect(() => {
    const byKey = (e: KeyboardEvent) => {
      if (e.key !== '\\' || !(e.metaKey || e.ctrlKey) || !matchMedia('(min-width: 900px)').matches) return
      e.preventDefault()
      toggle()
    }
    addEventListener('keydown', byKey)
    return () => removeEventListener('keydown', byKey)
  })

  useEffect(() => {
    if (entered.current === section) return
    entered.current = section
    document.querySelector<HTMLElement>('main h1')?.focus()
  }, [section])

  const ready = pupils !== null
  // The page draws only once the records are read, after the browser looked for the address's #anchor; again on each new page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `path` is the new page, whose anchor to look for
  useEffect(() => {
    if (ready && location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView())
  }, [ready, path])

  // A row in the phone's sheet of pupils leads to a new page; the sheet closes when it does.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `path` is the page the row led to
  useEffect(() => sheet.current?.close(), [path])

  if (!pupils) return null
  if (path === '/app' && !pupils.length) return children

  const place = (s: Section, phone = true) => (
    <li className={phone ? undefined : styles.wide}>
      <Link href={s.href} className={styles.row} aria-current={current(path, s.href)}>
        <Stationery name={s.figure} size={32} className={styles.figure} seated />
        <span className={styles.label}>{t[s.label]}</span>
      </Link>
    </li>
  )
  const close = () => sheet.current?.close()

  return (
    <div className={styles.shell} data-rail={rail || undefined}>
      <a href="#content" className={`quiet ${styles.skip}`}>
        {t.skip}
      </a>
      <nav className={styles.menu} aria-label={t.main}>
        <div className={styles.top}>
          <Link href="/app" className={styles.brand}>
            Pupilo
          </Link>
          <button type="button" className="icon" onClick={toggle} aria-label={rail ? t.expand : t.collapse} aria-keyshortcuts="Meta+\ Control+\">
            <Icon name="sidebar" />
          </button>
        </div>
        <button type="button" className={`${styles.row} ${styles.create}`} onClick={() => setCreating(true)}>
          <span className={styles.cover} aria-hidden="true">
            <PupilFront ghost />
          </span>
          <span className={styles.label}>{t.create}</span>
        </button>
        <ul className={styles.places}>
          {place(SHELF)}
          <li className={styles.phone}>
            <button
              type="button"
              className={styles.row}
              aria-current={path.startsWith('/pupils/') ? 'true' : undefined}
              onClick={() => sheet.current?.showModal()}
            >
              <span className={styles.stack} data-pupil={pupils[0]?.color} aria-hidden="true">
                <PupilFront />
              </span>
              {t.pupils}
            </button>
          </li>
          {place(PROGRESS)}
          {place(CLASS, false)}
        </ul>
        <div className={styles.pupils}>
          <span className={styles.group}>{t.pupils}</span>
          <List>
            {pupils
              .filter((p) => !p.archived)
              .map((p) => (
                <PupilRow key={p.id} pupil={p} path={path} />
              ))}
          </List>
        </div>
        <ul className={styles.last}>
          {place(SETTINGS)}
          {place(HELP, false)}
        </ul>
        <div className={styles.foot}>
          <Link href="/settings/privacy" className={`small ${styles.help}`} aria-current={path === '/settings/privacy' ? 'page' : undefined}>
            {t.privacy}
          </Link>
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </nav>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop closes the sheet; Escape does the same from the keyboard */}
      <dialog ref={sheet} className={styles.sheet} aria-labelledby="pupils-title" onClick={(e) => e.target === sheet.current && close()}>
        <div className={styles.sheetHead}>
          <h2 id="pupils-title">{t.pupils}</h2>
          <button type="button" className="close" aria-label={t.close} onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <List>
          {pupils
            .filter((p) => !p.archived)
            .map((p) => (
              <PupilRow key={p.id} pupil={p} path={path} />
            ))}
        </List>
        <div className={styles.sheetFoot}>
          <button
            type="button"
            className={`primary ${styles.create}`}
            onClick={() => {
              close()
              setCreating(true)
            }}
          >
            <Icon name="plus" />
            {t.create}
          </button>
          <Link href="/teacher" className="quiet" onClick={close}>
            {t.class}
          </Link>
          <Link href="/about" className="quiet" onClick={close}>
            {t.help}
          </Link>
          <Link href="/settings/privacy" className="quiet" onClick={close}>
            {t.privacy}
          </Link>
          <span className={styles.corner}>
            <ThemeToggle />
            <LanguageToggle />
          </span>
        </div>
      </dialog>
      <div className={styles.content}>
        <LessonRail.Provider value={setLessonRail}>{children}</LessonRail.Provider>
      </div>
      {creating && (
        <CreatePupil
          close={() => setCreating(false)}
          create={(pupil) => {
            update((all) => [...all, pupil])
            router.push(`/pupils/${pupil.id}`)
          }}
        />
      )}
    </div>
  )
}
