'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { usePupils } from '../../lib/storage'
import { Icon } from '../icons'
import { CreatePupil } from '../shelf/CreatePupil'
import { PupilFront, Stationery, type StationeryName } from '../stationery/Stationery'
import styles from './AppShell.module.css'

type Section = { href: string; label: string; figure: StationeryName }

const SHELF: Section = { href: '/', label: 'Prateleira', figure: 'cards' }
const PROGRESS: Section = { href: '/progress', label: 'Progresso', figure: 'report' }
const SETTINGS: Section = { href: '/settings', label: 'Ajustes', figure: 'eraser' }

const doubtLabel = (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`)

/** `page` on the link to this very URL, `true` on the menu row of the section it belongs to. */
function current(path: string, href: string) {
  if (path === href) return 'page'
  if (href === '/') return path.startsWith('/pupils/') ? 'true' : undefined
  return path.startsWith(`${href}/`) ? 'true' : undefined
}

/**
 * The frame of every page but the lesson, the first run and /site: one menu, drawn as a sidebar from 900px up and
 * as a floating bar of its three sections below that. It draws nothing until the records are read, and on / it
 * leaves the screen to the first run while there is no pupil. Hidden when printing.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const [pupils, update] = usePupils()
  const [creating, setCreating] = useState(false)
  const section = path.split('/')[1]
  const entered = useRef(section)

  useEffect(() => {
    if (entered.current === section) return
    entered.current = section
    document.querySelector<HTMLElement>('main h1')?.focus()
  }, [section])

  if (!pupils) return null
  if (path === '/' && !pupils.length) return children

  const row = (s: Section) => (
    <li>
      <Link
        href={s.href}
        className={styles.row}
        aria-current={current(path, s.href)}
        data-through-pupil={(s === SHELF && path.startsWith('/pupils/')) || undefined}
      >
        <Stationery name={s.figure} size={40} className={styles.figure} seated />
        {s.label}
      </Link>
    </li>
  )

  return (
    <div className={styles.shell}>
      <a href="#content" className={`quiet ${styles.skip}`}>
        Pular para o conteúdo
      </a>
      <nav className={styles.menu} aria-label="Principal">
        <Link href="/" className={styles.brand}>
          Pupilo
        </Link>
        <ul>
          {row(SHELF)}
          {row(PROGRESS)}
        </ul>
        <div className={styles.pupils}>
          <span className={styles.group}>Pupilos</span>
          <ul>
            {pupils.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/pupils/${p.id}/notebook`}
                  className={styles.row}
                  title={p.name}
                  aria-current={path.startsWith(`/pupils/${p.id}/`) ? 'true' : undefined}
                >
                  <span className={styles.cover} data-pupil={p.color} aria-hidden="true">
                    <PupilFront />
                  </span>
                  <span className={styles.name}>
                    {p.name}
                    <span className={styles.hidden}>, {p.topic}</span>
                  </span>
                  {p.doubts.length > 0 && (
                    <span className={styles.count}>
                      <span aria-hidden="true">{p.doubts.length}</span>
                      <span className={styles.hidden}>, {doubtLabel(p.doubts.length)}</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
            <li>
              <button type="button" className={styles.row} onClick={() => setCreating(true)}>
                <span className={`${styles.cover} ${styles.new}`} aria-hidden="true">
                  <Icon name="plus" />
                </span>
                Novo pupilo
              </button>
            </li>
          </ul>
        </div>
        <ul className={styles.last}>{row(SETTINGS)}</ul>
      </nav>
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
