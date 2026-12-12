'use client'

import Link from 'next/link'
import { type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../icons'
import type { SymbolName } from '../symbols'
import { IconButton } from '../ui/IconButton'
import styles from './Menu.module.css'

export type MenuItem = { label: string; icon?: SymbolName; danger?: boolean } & ({ onSelect: () => void } | { href: string })

/**
 * The "…" menu of one object. `label` names it for a screen reader ("Mais opções de Fubá"). `items` are actions or
 * links; `null` draws a divider between groups. It stays within the viewport and scrolls on short screens. Arrow keys, Home and End move
 * between items. Escape or a click outside closes it and focus goes back to the trigger; Tab closes it too and moves on
 * from the trigger, as APG "Menu Button" asks.
 */
export function Menu({ label, items }: { label: string; items: (MenuItem | null)[] }) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    const button = trigger.current
    const el = menu.current
    if (!open || !button || !el) return
    const style = getComputedStyle(el)
    const gap = Number.parseFloat(style.getPropertyValue('--space-1'))
    const margin = Number.parseFloat(style.getPropertyValue('--space-2'))
    const place = () => {
      const box = button.getBoundingClientRect()
      const below = innerHeight - box.bottom - gap - margin
      const above = box.top - gap - margin
      const up = el.offsetHeight > below && above > below
      const top = up ? box.top - gap - el.offsetHeight : box.bottom + gap
      el.style.top = `${Math.max(margin, Math.min(top, innerHeight - margin - el.offsetHeight))}px`
      el.style.left = `${Math.max(margin, Math.min(box.right - el.offsetWidth, innerWidth - margin - el.offsetWidth))}px`
      el.dataset.above = up ? 'true' : ''
    }
    place()
    el.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  const close = () => menu.current?.hidePopover()

  const keys = (event: KeyboardEvent) => {
    if (event.key === 'Tab') return close()
    const all = [...(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]
    const i = all.indexOf(document.activeElement as HTMLElement)
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    all[(to + all.length) % all.length]?.focus()
  }

  return (
    <>
      <IconButton ref={trigger} label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={id} popoverTarget={id}>
        <Icon name="more" />
      </IconButton>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        className={styles.menu}
        onToggle={(event) => setOpen(event.newState === 'open')}
        onKeyDown={keys}
      >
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
