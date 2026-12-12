'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'
import { useText } from '../../lib/i18n'
import type { PupilRecord } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { Icon } from '../icons'
import { FirstRun } from '../onboarding/FirstRun'
import { PupilStill } from '../pupil/Still'
import { CreatePupil } from '../shelf/CreatePupil'
import { PupilGhost, Stationery, type StationeryName } from '../stationery/Stationery'
import { Button, ButtonLink } from '../ui/Button'
import { IconButton } from '../ui/IconButton'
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

const SHELF: Section = { href: '/app', label: 'shelf', figure: 'bookcase' }
const PROGRESS: Section = { href: '/progress', label: 'progress', figure: 'report' }
const CLASS: Section = { href: '/teacher', label: 'class', figure: 'slate' }
const HELP: Section = { href: '/about', label: 'help', figure: 'help' }
const SETTINGS: Section = { href: '/settings', label: 'settings', figure: 'gear' }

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
          <PupilStill pupil={pupil} />
        </span>
      }
      title={
        <>
          <span className={styles.label}>{pupil.name}</span>
          <span className="visually-hidden">, {pupil.topic}</span>
        </>
      }
      trailing={
        pupil.doubts.length > 0 && (
          <span className={styles.count}>
            <span aria-hidden="true">{pupil.doubts.length}</span>
            <span className="visually-hidden">, {t.doubts(pupil.doubts.length)}</span>
          </span>
        )
      }
    />
  )
}

type Tip = { text: string; key?: string; x: number; y: number }

/**
 * The name of a rail item, in a bubble to its right, on hover or keyboard focus: the row's label, or a button's own name,
 * with its shortcut. It waits 400ms, then follows from item to item at once while it shows. Fixed to the window, so the
 * rail's clipping does not cut it.
 */
function RailTip({ menu, on }: { menu: RefObject<HTMLElement | null>; on: boolean }) {
  const [tip, setTip] = useState<Tip | null>(null)
  useEffect(() => {
    const nav = menu.current
    if (!on || !nav) return setTip(null)
    let timer = 0
    let shown = false
    const hide = () => {
      clearTimeout(timer)
      shown = false
      setTip(null)
    }
    const show = (target: EventTarget | null) => {
      const item = target instanceof Element ? target.closest<HTMLElement>('a, button') : null
      if (!item || !nav.contains(item)) return hide()
      const text = item.querySelector(`.${styles.label}`)?.textContent || item.getAttribute('aria-label')
      if (!text) return hide()
      const key = item.hasAttribute('aria-keyshortcuts') ? (/Mac|iP/.test(navigator.platform) ? '⌘\\' : 'Ctrl+\\') : undefined
      const place = () => {
        const box = item.getBoundingClientRect()
        shown = true
        setTip({ text, key, x: box.right + 8, y: box.top + box.height / 2 })
      }
      clearTimeout(timer)
      if (shown) place()
      else timer = window.setTimeout(place, 400)
    }
    const over = (e: PointerEvent) => e.pointerType !== 'touch' && show(e.target)
    const out = (e: PointerEvent) => !nav.contains(e.relatedTarget as Node) && hide()
    const focus = (e: FocusEvent) => (e.target as Element).matches(':focus-visible') && show(e.target)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    nav.addEventListener('pointerover', over)
    nav.addEventListener('pointerout', out)
    nav.addEventListener('focusin', focus)
    nav.addEventListener('focusout', hide)
    nav.addEventListener('click', hide)
    nav.addEventListener('scroll', hide, true)
    addEventListener('keydown', key)
    return () => {
      clearTimeout(timer)
      nav.removeEventListener('pointerover', over)
      nav.removeEventListener('pointerout', out)
      nav.removeEventListener('focusin', focus)
      nav.removeEventListener('focusout', hide)
      nav.removeEventListener('click', hide)
      nav.removeEventListener('scroll', hide, true)
      removeEventListener('keydown', key)
    }
  }, [menu, on])
  if (!tip) return null
  return (
    <span className={styles.tip} style={{ left: tip.x, top: tip.y }} aria-hidden="true">
      {tip.text}
      {tip.key && <kbd>{tip.key}</kbd>}
    </span>
  )
}

/**
 * The frame of every page but the first run and the landing at /, laid out like a chat app's sidebar from 900px up: "Novo
 * pupilo" and the few places at the top, the pupils as the long list, and Ajustes and the help at the bottom. Below
 * 900px it is a floating bar of Prateleira, Pupilos (a sheet with the list), Progresso and Ajustes. The button beside
 * "Pupilo", or Cmd+\ and Ctrl+\, collapses the sidebar to a rail of icons and opens it again, kept in the preferences.
 * It draws nothing until the records are read, and on /app it leaves the screen to the first run until the lesson opens.
 * Hidden when printing.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const [pupils, update] = usePupils()
  const [creating, setCreating] = useState(false)
  const [firstRunOpen, setFirstRunOpen] = useState(false)
  const t = useText(TEXT)
  const sheet = useRef<HTMLDialogElement>(null)
  const section = path.split('/')[1]
  const entered = useRef(section)
  const [preferences, setPreferences] = usePreferences()
  const menu = useRef<HTMLElement>(null)
  const rail = preferences.sidebar === 'rail'
  const toggle = () => {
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
    setFirstRunOpen(false)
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
  if (path === '/app' && (!pupils.length || firstRunOpen))
    return (
      <main>
        <FirstRun begin={() => setFirstRunOpen(true)} start={(id) => router.push(`/pupils/${id}`)} />
      </main>
    )

  const place = (s: Section, phone = true) => (
    <li className={phone ? undefined : styles.wide}>
      <Link href={s.href} className={styles.row} aria-current={current(path, s.href)}>
        <Stationery name={s.figure} size={32} className={styles.figure} />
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
      <nav ref={menu} className={styles.menu} aria-label={t.main} data-app-menu>
        <div className={styles.top}>
          <Link href="/app" className={styles.brand}>
            Pupilo
          </Link>
          <IconButton label={rail ? t.expand : t.collapse} onClick={toggle} aria-keyshortcuts="Meta+\ Control+\">
            <Icon name="sidebar" />
          </IconButton>
        </div>
        <button type="button" className={`${styles.row} ${styles.create}`} onClick={() => setCreating(true)}>
          <span className={styles.cover} aria-hidden="true">
            <PupilGhost />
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
                {pupils[0] ? <PupilStill pupil={pupils[0]} /> : <PupilGhost />}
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
          <IconButton shape="close" label={t.close} onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </IconButton>
        </div>
        <List>
          {pupils
            .filter((p) => !p.archived)
            .map((p) => (
              <PupilRow key={p.id} pupil={p} path={path} />
            ))}
        </List>
        <div className={styles.sheetFoot}>
          <Button
            variant="primary"
            className={styles.create}
            onClick={() => {
              close()
              setCreating(true)
            }}
          >
            <Icon name="plus" />
            {t.create}
          </Button>
          <ButtonLink variant="quiet" href="/teacher" onClick={close}>
            {t.class}
          </ButtonLink>
          <ButtonLink variant="quiet" href="/about" onClick={close}>
            {t.help}
          </ButtonLink>
          <ButtonLink variant="quiet" href="/settings/privacy" onClick={close}>
            {t.privacy}
          </ButtonLink>
          <span className={styles.corner}>
            <ThemeToggle />
            <LanguageToggle />
          </span>
        </div>
      </dialog>
      <RailTip menu={menu} on={rail} />
      <div className={styles.content}>{children}</div>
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
