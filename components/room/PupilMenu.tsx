'use client'

import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ACHIEVEMENTS, type AchievementId, type Choice, MAX_STICKERS, type TabShape, type Wearing, wardrobe, wornBy } from '../../lib/badges'
import { useLocale, useText } from '../../lib/i18n'
import { COLORS, type PupilColor, type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { exportPupil, fileName } from '../../lib/transfer'
import { Icon } from '../icons'
import { coverColor } from '../pupil/color'
import { ItemSnap } from '../pupil/iso/ItemSnap'
import { Pupil } from '../pupil/Pupil'
import { Menu, type MenuItem } from '../shell/Menu'
import styles from './PupilMenu.module.css'

const TEXT = {
  pt: {
    findSources: 'Buscar fontes',
    more: (name: string) => `Mais opções de ${name}`,
    name: 'Nome',
    customize: 'Personalizar',
    color: 'Cor',
    export: 'Exportar',
    print: 'Imprimir folha de estudo',
    sheet: 'Folha para o professor',
    archive: (archived: boolean): string => (archived ? 'Desarquivar' : 'Arquivar'),
    erase: 'Apagar',
    cancel: 'Cancelar',
    close: 'Fechar',
    save: 'Salvar',
    earns: (title: string, how: string) => `Ganhe a insígnia “${title}”: ${how.charAt(0).toLowerCase()}${how.slice(1)}.`,
    tabs: 'Marcadores',
    glasses: 'Óculos',
    noGlasses: 'Sem óculos',
    extras: 'Extras',
    stickers: 'Adesivos na capa',
    eraseTitle: (name: string) => `Apagar ${name}?`,
    eraseLine: (name: string) =>
      `O caderno, a conversa, as provas e o diploma de ${name} somem deste navegador. As conquistas que vieram só de ${name} também saem, e o seu título pode mudar. Não tem volta.`,
    eraseButton: (name: string) => `Apagar ${name}`,
  },
  en: {
    findSources: 'Find sources',
    more: (name: string) => `More options for ${name}`,
    name: 'Name',
    customize: 'Customize',
    color: 'Colour',
    export: 'Export',
    print: 'Print study sheet',
    sheet: "Teacher's sheet",
    archive: (archived: boolean) => (archived ? 'Unarchive' : 'Archive'),
    erase: 'Delete',
    cancel: 'Cancel',
    close: 'Close',
    save: 'Save',
    earns: (title: string, how: string) => `Earn the “${title}” badge: ${how.charAt(0).toLowerCase()}${how.slice(1)}.`,
    tabs: 'Tabs',
    glasses: 'Glasses',
    noGlasses: 'No glasses',
    extras: 'Extras',
    stickers: 'Stickers on the cover',
    eraseTitle: (name: string) => `Delete ${name}?`,
    eraseLine: (name: string) =>
      `${name}'s notebook, conversation, exams and diploma disappear from this browser. Achievements that came only from ${name} go too, and your title may change. There is no undo.`,
    eraseButton: (name: string) => `Delete ${name}`,
  },
}

/**
 * The "…" menu in a pupil's header, for what is done once in a while: the source search,
 * customise (its name, its colour and the accessories its badges released, with a live preview), export, print the study sheet, the
 * teacher's sheet, archive and delete. Customising and deleting open a dialog; deleting says it cannot be undone and returns to the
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
  const removing = useRef<HTMLDialogElement>(null)
  const dressing = useRef<HTMLDialogElement>(null)
  const next = name.trim()
  const [wearing, setWearing] = useState<Wearing>({})
  const [color, setColor] = useState<PupilColor>(pupil.color)
  // The live pupil draws its body in three.js, which needs the colour itself, not the token's name.
  const [cover, setCover] = useState('')
  useEffect(() => setCover(coverColor(color)), [color])
  const worn = wornBy({ ...pupil, wearing }, badges)
  const closet = wardrobe(badges)
  // What earns a locked item, in a tooltip over it on hover, on keyboard focus and on a tap.
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null)
  const tipRef = useRef<HTMLSpanElement>(null)
  const showTip = (button: HTMLElement, text: string) => {
    const r = button.getBoundingClientRect()
    setTip({ text, x: r.left + r.width / 2, y: r.top })
  }
  // Centred over its pill, kept inside the dialog.
  useLayoutEffect(() => {
    const el = tipRef.current
    const box = dressing.current?.getBoundingClientRect()
    if (!el || !box || !tip) return
    const half = el.offsetWidth / 2
    const x = Math.min(Math.max(tip.x, box.left + half + 8), box.right - half - 8)
    el.style.left = `${x}px`
  }, [tip])
  const earns = (badge: AchievementId) => {
    const a = ACHIEVEMENTS.find((x) => x.id === badge)
    return a ? t.earns(english ? a.en.title : a.title, english ? a.en.how : a.how) : ''
  }
  const chip = (c: Choice<string>, on: boolean, change: Wearing, icon?: ReactNode, badge?: ReactNode) => {
    if (c.locked && c.badge) {
      const text = earns(c.badge)
      return (
        <button
          key={c.value}
          type="button"
          className={styles.chip}
          aria-disabled="true"
          aria-description={text}
          onPointerEnter={(e) => showTip(e.currentTarget, text)}
          onPointerLeave={() => setTip(null)}
          onFocus={(e) => showTip(e.currentTarget, text)}
          onBlur={() => setTip(null)}
          onClick={(e) => showTip(e.currentTarget, text)}
        >
          {icon}
          <span>{english ? c.en : c.label}</span>
          <i className={styles.lock}>
            <Icon name="lock" />
          </i>
        </button>
      )
    }
    return (
      <button key={c.value || c.label} type="button" className={styles.chip} aria-pressed={on} onClick={() => setWearing((w) => ({ ...w, ...change }))}>
        {icon}
        {english ? c.en : c.label}
        {badge}
      </button>
    )
  }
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

  const tools: MenuItem[] = [...(findSource ? [{ label: t.findSources, icon: 'search' as const, onSelect: findSource }] : [])]

  return (
    <>
      <Menu
        label={t.more(pupil.name)}
        items={[
          ...tools,
          ...(tools.length ? [null] : []),
          {
            label: t.customize,
            icon: 'palette',
            onSelect: () => {
              setName(pupil.name)
              setWearing(pupil.wearing ?? {})
              setColor(pupil.color)
              setTip(null)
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
      <dialog ref={dressing} className={`${styles.dialog} ${styles.wide}`} aria-labelledby="dress-title" onScroll={() => setTip(null)}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!next) return
            update((all) => all.map((p) => (p.id === pupil.id ? { ...p, name: next, color, wearing } : p)))
            dressing.current?.close()
          }}
        >
          <div className={styles.head}>
            <h2 id="dress-title">{t.customize}</h2>
            <button type="button" className="close" aria-label={t.close} onClick={() => dressing.current?.close()}>
              <Icon name="close" />
            </button>
          </div>
          {cover ? <Pupil color={cover} sections={sectionsOf(pupil)} worn={worn} className={styles.preview} /> : <div className={styles.preview} />}
          <label className={styles.field}>
            <span>{t.name}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} required />
          </label>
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
            closet.tabs.map((c) =>
              chip(
                c,
                worn.tabs === c.value,
                { tabs: c.value as TabShape },
                <ItemSnap item={{ tab: c.value as TabShape }} cover={cover} locked={c.locked} className={styles.tab} />,
              ),
            ),
          )}
          {items(t.glasses, [
            chip({ value: '', label: t.noGlasses, en: t.noGlasses, locked: false }, !worn.glasses, { glasses: undefined }),
            ...closet.glasses.map((c) =>
              chip(c, worn.glasses === c.value, { glasses: c.value }, <ItemSnap item={c.value} cover={cover} locked={c.locked} className={styles.tab} />),
            ),
          ])}
          {items(
            t.extras,
            closet.extras.map((c) =>
              chip(
                c,
                worn[c.value],
                { [c.value]: !worn[c.value] },
                <ItemSnap item={c.value as Exclude<typeof c.value, 'leather'>} cover={cover} locked={c.locked} className={styles.tab} />,
              ),
            ),
          )}
          {items(
            // The count shows once a set of stickers is released.
            closet.stickers.some((c) => !c.locked) ? `${t.stickers} (${worn.stickers.length}/${MAX_STICKERS})` : t.stickers,
            closet.stickers.map((c) => {
              const order = worn.stickers.indexOf(c.value)
              const on = order >= 0
              return chip(
                c,
                on,
                { stickers: on ? worn.stickers.filter((e) => e !== c.value) : [...worn.stickers, c.value].slice(-MAX_STICKERS) },
                undefined,
                on ? <i className={styles.lock}>{order + 1}</i> : undefined,
              )
            }),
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
        {tip && (
          <span ref={tipRef} role="tooltip" className={styles.tip} style={{ left: tip.x, top: tip.y }}>
            {tip.text}
          </span>
        )}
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
