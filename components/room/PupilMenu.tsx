'use client'

import { useRouter } from 'next/navigation'
import { type ReactNode, useRef, useState } from 'react'
import { type AchievementId, EXTRAS, GLASSES, MAX_STICKERS, stickersFor, TAB_SHAPES, type Wearing, wornBy } from '../../lib/badges'
import { useLocale, useText } from '../../lib/i18n'
import { headOnlyOf, type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { exportPupil, fileName } from '../../lib/transfer'
import { coverColor } from '../pupil/color'
import { IsoPupil } from '../pupil/iso/IsoPupil'
import { Menu, type MenuItem } from '../shell/Menu'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Field } from '../ui/Field'
import styles from './PupilMenu.module.css'

const TEXT = {
  pt: {
    closedBook: (on: boolean): string => (on ? 'Desativar “Sem consulta”' : 'Ativar “Sem consulta”'),
    findSources: 'Buscar fontes',
    more: (name: string) => `Mais opções de ${name}`,
    rename: 'Renomear',
    openCover: 'Abrir capa',
    closeCover: 'Fechar capa',
    accessories: 'Acessórios',
    export: 'Exportar',
    print: 'Imprimir folha de estudo',
    sheet: 'Folha para o professor',
    archive: (archived: boolean): string => (archived ? 'Desarquivar' : 'Arquivar'),
    erase: 'Apagar',
    renameLine: 'Até 16 caracteres. O caderno, as provas e as conquistas continuam os mesmos.',
    newName: 'Novo nome',
    cancel: 'Cancelar',
    save: 'Salvar',
    accessoriesLine: 'O que as suas insígnias liberaram. Novas insígnias liberam mais.',
    tabs: 'Marcadores',
    glasses: 'Óculos',
    noGlasses: 'Sem óculos',
    extras: 'Extras',
    stickers: (max: number) => `Adesivos, até ${max}`,
    eraseTitle: (name: string) => `Apagar ${name}?`,
    eraseLine: (name: string) =>
      `O caderno, a conversa, as provas e o diploma de ${name} somem deste navegador. As conquistas que vieram só de ${name} também saem, e o seu título pode mudar. Não tem volta.`,
    eraseButton: (name: string) => `Apagar ${name}`,
  },
  en: {
    openCover: 'Open cover',
    closeCover: 'Close cover',
    closedBook: (on: boolean): string => (on ? 'Turn off closed book' : 'Turn on closed book'),
    findSources: 'Find sources',
    more: (name: string) => `More options for ${name}`,
    rename: 'Rename',
    accessories: 'Accessories',
    export: 'Export',
    print: 'Print study sheet',
    sheet: "Teacher's sheet",
    archive: (archived: boolean) => (archived ? 'Unarchive' : 'Archive'),
    erase: 'Delete',
    renameLine: 'Up to 16 characters. The notebook, the exams and the achievements stay the same.',
    newName: 'New name',
    cancel: 'Cancel',
    save: 'Save',
    accessoriesLine: 'What your badges unlocked. New badges unlock more.',
    tabs: 'Tabs',
    glasses: 'Glasses',
    noGlasses: 'No glasses',
    extras: 'Extras',
    stickers: (max: number) => `Stickers, up to ${max}`,
    eraseTitle: (name: string) => `Delete ${name}?`,
    eraseLine: (name: string) =>
      `${name}'s notebook, conversation, exams and diploma disappear from this browser. Achievements that came only from ${name} go too, and your title may change. There is no undo.`,
    eraseButton: (name: string) => `Delete ${name}`,
  },
}

/**
 * The "…" menu in a pupil's header, for what is done once in a while: the source search, rename,
 * export, print the study sheet, the teacher's sheet, delete, and the accessories its badges released. Renaming, the accessories and deleting open a dialog; deleting says it cannot be undone and returns to the
 * shelf. The menu is the design system's `Menu`.
 */
export function PupilMenu({
  pupil,
  badges,
  printSheet,
  setClosedBook,
  findSource,
}: {
  pupil: PupilRecord
  /** The user's badges, which release the accessories. */
  badges: AchievementId[]
  printSheet: () => void
  setClosedBook: (on: boolean) => void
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
  const [{ pupilStyle }] = usePreferences()
  const [preview, setPreview] = useState(false)
  const [opened, setOpened] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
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

  const closedBook = headOnlyOf(pupil)
  const tools: MenuItem[] = [
    { label: t.closedBook(closedBook), onSelect: () => setClosedBook(!closedBook) },
    ...(findSource ? [{ label: t.findSources, onSelect: findSource }] : []),
  ]

  return (
    <>
      <Menu
        label={t.more(pupil.name)}
        items={[
          ...tools,
          ...(tools.length ? [null] : []),
          {
            label: t.rename,
            onSelect: () => {
              setName(pupil.name)
              renaming.current?.showModal()
            },
          },
          ...(shapes || glasses.length || extras.length || stickers.length
            ? [
                {
                  label: t.accessories,
                  onSelect: () => {
                    setWearing(pupil.wearing ?? {})
                    setOpened(false)
                    setPreview(true)
                    dressing.current?.showModal()
                  },
                },
              ]
            : []),
          { label: t.export, onSelect: download },
          { label: t.print, onSelect: printSheet },
          { label: t.sheet, href: `/pupils/${pupil.id}/sheet` },
          null,
          {
            label: t.archive(Boolean(pupil.archived)),
            onSelect: () => update((all) => all.map((p) => (p.id === pupil.id ? { ...p, archived: pupil.archived ? undefined : true } : p))),
          },
          { label: t.erase, danger: true, onSelect: () => removing.current?.showModal() },
        ]}
      />
      <Dialog ref={renaming} className={styles.dialog} labelledBy="rename-title">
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
          <Field label={t.newName} value={name} onChange={(e) => setName(e.target.value)} maxLength={16} />
          <div className={styles.actions}>
            <Button variant="quiet" onClick={() => renaming.current?.close()}>
              {t.cancel}
            </Button>
            <Button variant="primary" type="submit" disabled={!next || next === pupil.name}>
              {t.save}
            </Button>
          </div>
        </form>
      </Dialog>
      <Dialog onClose={() => setPreview(false)} ref={dressing} className={styles.dialog} labelledBy="dress-title">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            update((all) => all.map((p) => (p.id === pupil.id ? { ...p, wearing } : p)))
            dressing.current?.close()
          }}
        >
          <h2 id="dress-title">{t.accessories}</h2>
          <p className="muted small">{t.accessoriesLine}</p>
          {preview && !unavailable && pupilStyle === 'drawn' && (
            <div className={styles.preview}>
              <IsoPupil
                color={coverColor(pupil.color)}
                sections={sectionsOf(pupil)}
                worn={worn}
                pupilName={pupil.name}
                open={opened ? 2.8 : 0}
                onUnavailable={setUnavailable}
                className={styles.model}
              />
              <Button variant="quiet" onClick={() => setOpened((v) => !v)}>
                {opened ? t.closeCover : t.openCover}
              </Button>
            </div>
          )}
          {shapes &&
            items(
              t.tabs,
              TAB_SHAPES.map((shape) => chip(english ? shape.en : shape.label, worn.tabs === shape.value, { tabs: shape.value })),
            )}
          {glasses.length > 0 &&
            items(t.glasses, [
              chip(t.noGlasses, !worn.glasses, { glasses: undefined }),
              ...glasses.map((g) => chip(english ? g.en : g.label, worn.glasses === g.value, { glasses: g.value })),
            ])}
          {extras.length > 0 &&
            items(
              t.extras,
              extras.map((e) => chip(english ? e.en : e.label, worn[e.key], { [e.key]: !worn[e.key] })),
            )}
          {stickers.length > 0 &&
            items(
              t.stickers(MAX_STICKERS),
              stickers.map((emoji) => {
                const on = worn.stickers.includes(emoji)
                return chip(emoji, on, { stickers: on ? worn.stickers.filter((s) => s !== emoji) : [...worn.stickers, emoji].slice(-MAX_STICKERS) })
              }),
            )}
          <div className={styles.actions}>
            <Button variant="quiet" onClick={() => dressing.current?.close()}>
              {t.cancel}
            </Button>
            <Button variant="primary" type="submit">
              {t.save}
            </Button>
          </div>
        </form>
      </Dialog>
      <Dialog ref={removing} className={styles.dialog} labelledBy="remove-title">
        <h2 id="remove-title">{t.eraseTitle(pupil.name)}</h2>
        <p className="muted">{t.eraseLine(pupil.name)}</p>
        <div className={styles.actions}>
          <Button variant="quiet" onClick={() => removing.current?.close()}>
            {t.cancel}
          </Button>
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
      </Dialog>
    </>
  )
}
