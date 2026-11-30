'use client'

import { useRouter } from 'next/navigation'
import { type ReactNode, useRef, useState } from 'react'
import { type AchievementId, EXTRAS, GLASSES, MAX_STICKERS, stickersFor, TAB_SHAPES, type Wearing, wornBy } from '../../lib/badges'
import type { PupilRecord } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { exportPupil, fileName } from '../../lib/transfer'
import { Menu, type MenuItem } from '../shell/Menu'
import styles from './PupilMenu.module.css'

/**
 * The "…" menu in a pupil's header, for what is done once in a while: the pupil's voice, the source search, rename,
 * export, print the study sheet, the teacher's sheet, delete, and the accessories its badges released. Renaming, the accessories and deleting open a dialog; deleting says it cannot be undone and returns to the
 * shelf. The menu is the design system's `Menu`.
 */
export function PupilMenu({
  pupil,
  badges,
  printSheet,
  voice,
  findSource,
}: {
  pupil: PupilRecord
  /** The user's badges, which release the accessories. */
  badges: AchievementId[]
  printSheet: () => void
  /** The pupil's voice, where the browser speaks: muted or not, and the switch. */
  voice?: { muted: boolean; toggle: () => void }
  /** Opens the source search, where it is on. */
  findSource?: () => void
}) {
  const [, update] = usePupils()
  const router = useRouter()
  const [name, setName] = useState(pupil.name)
  const renaming = useRef<HTMLDialogElement>(null)
  const removing = useRef<HTMLDialogElement>(null)
  const dressing = useRef<HTMLDialogElement>(null)
  const next = name.trim()
  const [wearing, setWearing] = useState<Wearing>({})
  const worn = wornBy({ ...pupil, wearing }, badges)
  const glasses = GLASSES.filter((g) => badges.includes(g.badge))
  const extras = EXTRAS.filter((e) => badges.includes(e.badge))
  const stickers = stickersFor(badges)
  const shapes = badges.includes('exams-1')
  const chip = (label: string, on: boolean, change: Wearing) => (
    <button key={label} type="button" className={styles.chip} aria-pressed={on} onClick={() => setWearing((w) => ({ ...w, ...change }))}>
      {label}
    </button>
  )
  const items = (legend: string, chips: ReactNode) => (
    <fieldset className={styles.items}>
      <legend>{legend}</legend>
      <div>{chips}</div>
    </fieldset>
  )

  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([exportPupil(pupil)], { type: 'application/json' }))
    link.download = fileName(pupil)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const tools: MenuItem[] = [
    ...(voice ? [{ label: voice.muted ? `Ouvir a voz de ${pupil.name}` : `Silenciar ${pupil.name}`, onSelect: voice.toggle }] : []),
    ...(findSource ? [{ label: 'Buscar fontes', onSelect: findSource }] : []),
  ]

  return (
    <>
      <Menu
        label={`Mais opções de ${pupil.name}`}
        items={[
          ...tools,
          ...(tools.length ? [null] : []),
          {
            label: 'Renomear',
            onSelect: () => {
              setName(pupil.name)
              renaming.current?.showModal()
            },
          },
          ...(shapes || glasses.length || extras.length || stickers.length
            ? [
                {
                  label: 'Acessórios',
                  onSelect: () => {
                    setWearing(pupil.wearing ?? {})
                    dressing.current?.showModal()
                  },
                },
              ]
            : []),
          { label: 'Exportar', onSelect: download },
          { label: 'Imprimir folha de estudo', onSelect: printSheet },
          { label: 'Folha para o professor', href: `/pupils/${pupil.id}/sheet` },
          null,
          {
            label: pupil.archived ? 'Desarquivar' : 'Arquivar',
            onSelect: () => update((all) => all.map((p) => (p.id === pupil.id ? { ...p, archived: pupil.archived ? undefined : true } : p))),
          },
          { label: 'Apagar', danger: true, onSelect: () => removing.current?.showModal() },
        ]}
      />
      <dialog ref={renaming} className={styles.dialog} aria-labelledby="rename-title">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!next) return
            update((all) => all.map((p) => (p.id === pupil.id ? { ...p, name: next } : p)))
            renaming.current?.close()
          }}
        >
          <h2 id="rename-title">Renomear</h2>
          <p className="muted small">Até 16 caracteres. O caderno, as provas e as conquistas continuam os mesmos.</p>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} aria-label="Novo nome" />
          <div className={styles.actions}>
            <button type="button" className="quiet" onClick={() => renaming.current?.close()}>
              Cancelar
            </button>
            <button type="submit" className="primary" disabled={!next || next === pupil.name}>
              Salvar
            </button>
          </div>
        </form>
      </dialog>
      <dialog ref={dressing} className={styles.dialog} aria-labelledby="dress-title">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            update((all) => all.map((p) => (p.id === pupil.id ? { ...p, wearing } : p)))
            dressing.current?.close()
          }}
        >
          <h2 id="dress-title">Acessórios</h2>
          <p className="muted small">O que as suas conquistas liberaram. Novas conquistas liberam mais.</p>
          {shapes &&
            items(
              'Marcadores',
              TAB_SHAPES.map((t) => chip(t.label, worn.tabs === t.value, { tabs: t.value })),
            )}
          {glasses.length > 0 &&
            items('Óculos', [
              chip('Sem óculos', !worn.glasses, { glasses: undefined }),
              ...glasses.map((g) => chip(g.label, worn.glasses === g.value, { glasses: g.value })),
            ])}
          {extras.length > 0 &&
            items(
              'Extras',
              extras.map((e) => chip(e.label, worn[e.key], { [e.key]: !worn[e.key] })),
            )}
          {stickers.length > 0 &&
            items(
              `Adesivos na contracapa, até ${MAX_STICKERS}`,
              stickers.map((emoji) => {
                const on = worn.stickers.includes(emoji)
                return chip(emoji, on, { stickers: on ? worn.stickers.filter((s) => s !== emoji) : [...worn.stickers, emoji].slice(-MAX_STICKERS) })
              }),
            )}
          <div className={styles.actions}>
            <button type="button" className="quiet" onClick={() => dressing.current?.close()}>
              Cancelar
            </button>
            <button type="submit" className="primary">
              Salvar
            </button>
          </div>
        </form>
      </dialog>
      <dialog ref={removing} className={styles.dialog} aria-labelledby="remove-title">
        <h2 id="remove-title">Apagar {pupil.name}?</h2>
        <p className="muted">
          O caderno, a conversa, as provas e o diploma de {pupil.name} somem deste navegador. As conquistas que vieram só de {pupil.name} também saem, e o seu
          título pode mudar. Não tem volta.
        </p>
        <div className={styles.actions}>
          <button type="button" className="quiet" onClick={() => removing.current?.close()}>
            Cancelar
          </button>
          <button
            type="button"
            className={styles.danger}
            onClick={() => {
              router.push('/')
              update((all) => all.filter((p) => p.id !== pupil.id))
            }}
          >
            Apagar {pupil.name}
          </button>
        </div>
      </dialog>
    </>
  )
}
