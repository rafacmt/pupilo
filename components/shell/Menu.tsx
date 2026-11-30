'use client'

import Link from 'next/link'
import { type KeyboardEvent, type ToggleEvent, useId, useRef, useState } from 'react'
import { type ICONS, Icon } from '../icons'
import styles from './Menu.module.css'

export type MenuItem = { label: string; icon?: keyof typeof ICONS; danger?: boolean } & ({ onSelect: () => void } | { href: string })

/**
 * The "…" menu of one object. `label` names it for a screen reader ("Mais opções de Fubá"). `items` are actions or
 * links; `null` draws a divider between groups. It opens under the trigger, aligned to its right edge, above it when
 * there is no room below. Arrow keys, Home and End move between items; Escape or a click outside closes it, and focus
 * goes back to the trigger.
 */
export function Menu({ label, items }: { label: string; items: (MenuItem | null)[] }) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  const toggled = (event: ToggleEvent<HTMLDivElement>) => {
    const isOpen = event.newState === 'open'
    setOpen(isOpen)
    const box = trigger.current?.getBoundingClientRect()
    const el = menu.current
    if (!isOpen || !box || !el) return
    const below = box.bottom + 4 + el.offsetHeight <= innerHeight
    el.style.top = `${below ? box.bottom + 4 : box.top - 4 - el.offsetHeight}px`
    el.style.left = `${Math.max(8, box.right - el.offsetWidth)}px`
    el.dataset.above = below ? '' : 'true'
    el.querySelector<HTMLElement>('[role=menuitem]')?.focus()
  }

  const keys = (event: KeyboardEvent) => {
    const all = [...(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]
    const i = all.indexOf(document.activeElement as HTMLElement)
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    all[(to + all.length) % all.length]?.focus()
  }

  const close = () => menu.current?.hidePopover()

  return (
    <>
      <button ref={trigger} type="button" className="icon" aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={id} popoverTarget={id}>
        <Icon name="more" />
      </button>
      <div ref={menu} id={id} popover="auto" role="menu" aria-label={label} className={styles.menu} onToggle={toggled} onKeyDown={keys}>
        {items.map((item, i) =>
          item === null ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: dividers have no identity of their own
            <hr key={`divider-${i}`} />
          ) : 'href' in item ? (
            <Link key={item.label} role="menuitem" tabIndex={-1} href={item.href} data-danger={item.danger || undefined} onClick={close}>
              {item.icon && <Icon name={item.icon} />}
              {item.label}
            </Link>
          ) : (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              data-danger={item.danger || undefined}
              onClick={() => {
                close()
                item.onSelect()
              }}
            >
              {item.icon && <Icon name={item.icon} />}
              {item.label}
            </button>
          ),
        )}
      </div>
    </>
  )
}
