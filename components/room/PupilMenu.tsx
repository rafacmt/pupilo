'use client'

import { useRouter } from 'next/navigation'
import { type ReactNode, useRef, useState } from 'react'
import { ACHIEVEMENTS, type AchievementId, type Choice, MAX_STICKERS, type Wearing, wardrobe, wornBy } from '../../lib/badges'
import { useLocale, useText } from '../../lib/i18n'
import { COLORS, type PupilColor, type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { exportPupil, fileName } from '../../lib/transfer'
import { Icon } from '../icons'
import { Pupil } from '../pupil/Pupil'
import { Menu, type MenuItem } from '../shell/Menu'
import styles from './PupilMenu.module.css'

const TEXT = {
  pt: {
    findSources: 'Buscar fontes',
    more: (name: string) => `Mais opções de ${name}`,
    rename: 'Renomear',
    customize: 'Personalizar',
    color: 'Cor',
    export: 'Exportar',
    print: 'Imprimir folha de estudo',
    sheet: 'Folha para o professor',
    archive: (archived: boolean): string => (archived ? 'Desarquivar' : 'Arquivar'),
    erase: 'Apagar',
    renameLine: 'Até 16 caracteres. O caderno, as provas e as conquistas continuam os mesmos.',
    newName: 'Novo nome',
    cancel: 'Cancelar',
    save: 'Salvar',
    accessoriesLine: 'A cor é livre. O resto, as suas insígnias liberam.',
    earns: (title: string, how: string) => `Ganhe a insígnia “${title}”: ${how.charAt(0).toLowerCase()}${how.slice(1)}.`,
    tabs: 'Marcadores',
    glasses: 'Óculos',
    noGlasses: 'Sem óculos',
    extras: 'Extras',
    stickers: (max: number) => `Adesivos na contracapa, até ${max}`,
    eraseTitle: (name: string) => `Apagar ${name}?`,
    eraseLine: (name: string) =>
      `O caderno, a conversa, as provas e o diploma de ${name} somem deste navegador. As conquistas que vieram só de ${name} também saem, e o seu título pode mudar. Não tem volta.`,
    eraseButton: (name: string) => `Apagar ${name}`,
  },
  en: {
    findSources: 'Find sources',
    more: (name: string) => `More options for ${name}`,
    rename: 'Rename',
    customize: 'Customize',
    color: 'Colour',
    export: 'Export',
    print: 'Print study sheet',
    sheet: "Teacher's sheet",
    archive: (archived: boolean) => (archived ? 'Unarchive' : 'Archive'),
    erase: 'Delete',
    renameLine: 'Up to 16 characters. The notebook, the exams and the achievements stay the same.',
    newName: 'New name',
    cancel: 'Cancel',
    save: 'Save',
    accessoriesLine: 'The colour is yours to pick. Your badges unlock the rest.',
    earns: (title: string, how: string) => `Earn the “${title}” badge: ${how.charAt(0).toLowerCase()}${how.slice(1)}.`,
    tabs: 'Tabs',
    glasses: 'Glasses',
    noGlasses: 'No glasses',
    extras: 'Extras',
    stickers: (max: number) => `Stickers on the back cover, up to ${max}`,
    eraseTitle: (name: string) => `Delete ${name}?`,
    eraseLine: (name: string) =>
      `${name}'s notebook, conversation, exams and diploma disappear from this browser. Achievements that came only from ${name} go too, and your title may change. There is no undo.`,
    eraseButton: (name: string) => `Delete ${name}`,
  },
}

/**
 * The "…" menu in a pupil's header, for what is done once in a while: the source search, rename,
 * customise (its colour and the accessories its badges released, with a live preview), export, print the study sheet, the
 * teacher's sheet, archive and delete. Renaming, customising and deleting open a dialog; deleting says it cannot be undone and returns to the
 * shelf. The menu is the design system's `Menu`.
 */
export function PupilMenu({
  pupil,
  badges,
  printSheet,
  findSource,
}: {
  pupil: PupilRecord
  /** The user's badges, which release the accessories. */
  badges: AchievementId[]
  printSheet: () => void
  /** Opens the source search, where it is on. */
  findSource?: () => void
}) {
  const t = useText(TEXT)
  const english = useLocale() === 'en'
  const [, update] = usePupils()
  const router = useRouter()
  const [name, setName] = useState(pupil.name)
  const renaming = useRef<HTMLDialogElement>(null)
  const removing = useRef<HTMLDialogElement>(null)
  const dressing = useRef<HTMLDialogElement>(null)
  const next = name.trim()
  const [wearing, setWearing] = useState<Wearing>({})
  const [color, setColor] = useState<PupilColor>(pupil.color)
  const worn = wornBy({ ...pupil, wearing }, badges)
  const closet = wardrobe(badges)
  // What earns a locked item, said on hover, on keyboard focus, and under its section on a tap.
  const [hint, setHint] = useState<{ section: string; text: string } | null>(null)
  const earns = (badge: AchievementId) => {
    const a = ACHIEVEMENTS.find((x) => x.id === badge)
    return a ? t.earns(english ? a.en.title : a.title, english ? a.en.how : a.how) : ''
  }
  const chip = (c: Choice<string>, on: boolean, change: Wearing, section = '') => {
    if (c.locked && c.badge) {
      const text = earns(c.badge)
      return (
        <button
          key={c.value}
          type="button"
          className={styles.chip}
          aria-disabled="true"
          aria-description={text}
          title={text}
          onFocus={() => setHint({ section, text })}
          onClick={() => setHint({ section, text })}
        >
          <Icon name="lock" />
          {english ? c.en : c.label}
        </button>
      )
    }
    return (
      <button key={c.value || c.label} type="button" className={styles.chip} aria-pressed={on} onClick={() => setWearing((w) => ({ ...w, ...change }))}>
        {english ? c.en : c.label}
      </button>
    )
  }
  const items = (legend: string, chips: ReactNode, section?: string) => (
    <fieldset className={styles.items}>
      <legend>{legend}</legend>
      <div>{chips}</div>
      {section && hint?.section === section && <p className="muted small">{hint.text}</p>}
    </fieldset>
  )

  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([exportPupil(pupil)], { type: 'application/json' }))
    link.download = fileName(pupil)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const tools: MenuItem[] = [...(findSource ? [{ label: t.findSources, icon: 'search' as const, onSelect: findSource }] : [])]

  return (
    <>
      <Menu
        label={t.more(pupil.name)}
        items={[
          ...tools,
          ...(tools.length ? [null] : []),
          {
            label: t.rename,
            icon: 'pencil',
            onSelect: () => {
              setName(pupil.name)
              renaming.current?.showModal()
            },
          },
          {
            label: t.customize,
            icon: 'palette',
            onSelect: () => {
              setWearing(pupil.wearing ?? {})
              setColor(pupil.color)
              setHint(null)
              dressing.current?.showModal()
            },
          },
          { label: t.export, icon: 'share', onSelect: download },
          { label: t.print, icon: 'print', onSelect: printSheet },
          { label: t.sheet, icon: 'sheet', href: `/pupils/${pupil.id}/sheet` },
          null,
          {
            label: t.archive(Boolean(pupil.archived)),
            icon: pupil.archived ? 'unarchive' : 'archive',
            onSelect: () => update((all) => all.map((p) => (p.id === pupil.id ? { ...p, archived: pupil.archived ? undefined : true } : p))),
          },
          { label: t.erase, icon: 'trash', danger: true, onSelect: () => removing.current?.showModal() },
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
          <h2 id="rename-title">{t.rename}</h2>
          <p className="muted small">{t.renameLine}</p>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} aria-label={t.newName} />
          <div className={styles.actions}>
            <button type="button" className="quiet" onClick={() => renaming.current?.close()}>
              {t.cancel}
            </button>
            <button type="submit" className="primary" disabled={!next || next === pupil.name}>
              {t.save}
            </button>
          </div>
        </form>
      </dialog>
      <dialog ref={dressing} className={styles.dialog} aria-labelledby="dress-title">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            update((all) => all.map((p) => (p.id === pupil.id ? { ...p, color, wearing } : p)))
            dressing.current?.close()
          }}
        >
          <h2 id="dress-title">{t.customize}</h2>
          <Pupil color={color} sections={sectionsOf(pupil)} worn={worn} className={styles.preview} />
          <p className="muted small">{t.accessoriesLine}</p>
          {items(
            t.color,
            COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                className={styles.swatch}
                style={{ background: `var(--pupil-${c.name})` }}
                aria-label={english ? c.en : c.label}
                aria-pressed={color === c.name}
                onClick={() => setColor(c.name)}
              />
            )),
          )}
          {items(
            t.tabs,
            closet.tabs.map((c) => chip(c, worn.tabs === c.value, { tabs: c.value }, 'tabs')),
            'tabs',
          )}
          {items(
            t.glasses,
            [
              chip({ value: '', label: t.noGlasses, en: t.noGlasses, locked: false }, !worn.glasses, { glasses: undefined }),
              ...closet.glasses.map((c) => chip(c, worn.glasses === c.value, { glasses: c.value }, 'glasses')),
            ],
            'glasses',
          )}
          {items(
            t.extras,
            closet.extras.map((c) => chip(c, worn[c.value], { [c.value]: !worn[c.value] }, 'extras')),
            'extras',
          )}
          {items(
            t.stickers(MAX_STICKERS),
            closet.stickers.map((c) => {
              const on = worn.stickers.includes(c.value)
              return chip(c, on, { stickers: on ? worn.stickers.filter((e) => e !== c.value) : [...worn.stickers, c.value].slice(-MAX_STICKERS) }, 'stickers')
            }),
            'stickers',
          )}
          <div className={styles.actions}>
            <button type="button" className="quiet" onClick={() => dressing.current?.close()}>
              {t.cancel}
            </button>
            <button type="submit" className="primary">
              {t.save}
            </button>
          </div>
        </form>
      </dialog>
      <dialog ref={removing} className={styles.dialog} aria-labelledby="remove-title">
        <h2 id="remove-title">{t.eraseTitle(pupil.name)}</h2>
        <p className="muted">{t.eraseLine(pupil.name)}</p>
        <div className={styles.actions}>
          <button type="button" className="quiet" onClick={() => removing.current?.close()}>
            {t.cancel}
          </button>
          <button
            type="button"
            className={styles.danger}
            onClick={() => {
              router.push('/app')
              update((all) => all.filter((p) => p.id !== pupil.id))
            }}
          >
            {t.eraseButton(pupil.name)}
          </button>
        </div>
      </dialog>
    </>
  )
}
