'use client'

import { type CSSProperties, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import type { TabShape } from '../../../lib/badges'
import { LIVE } from '../../stationery/figures'
import stationery from '../../stationery/Stationery.module.css'
import { EYE_Y, EYES, type Item, itemMarkup } from '../drawing'
import { createBody } from './body'
import { ELASTIC_DARK, elasticPath } from './IsoPupil'
import { FRAME, type IsoBody, MARGIN, toScreen } from './projection'
import { paint } from './renderer'

/** Pixels per box unit a 3D snapshot is drawn at, before it is shrunk into its place. */
const DENSITY = 8

/**
 * One thing the live pupil wears, alone, drawn by the same code that draws it on the pupil, for the previews in
 * "Personalizar". A tab shape or the hat is a snapshot of the three.js body with only that part shown, cropped to it; the
 * glasses, the teeth, the patch and the ribbon are the face's own SVG on the cover's plane, cropped to what they draw.
 * `cover` is the pupil's colour, which the ribbon takes; `locked` draws it as a silhouette in `--silhouette`.
 */
export function ItemSnap({
  item,
  cover,
  locked,
  className,
}: {
  item: { tab: TabShape } | 'hat' | 'ribbon' | Item
  cover: string
  locked?: boolean
  className?: string
}) {
  const style = { '--pupil': cover } as CSSProperties
  if (typeof item === 'object' || item === 'hat')
    return (
      <BodySnap
        part={item === 'hat' ? 'hat' : 'tab'}
        setup={(body) => (item === 'hat' ? body.setHat(true) : body.setTabShape(item.tab))}
        locked={locked}
        className={className}
        style={style}
      />
    )
  return (
    <CoverSnap
      markup={
        item === 'ribbon'
          ? // The ribbon over the cover at half strength, so the band stands out on the pupil it is worn by.
            `<rect width="42" height="58" rx="1.5" style="fill:var(--pupil);opacity:0.5"/><path d="${elasticPath(0, 29)}" style="fill:${ELASTIC_DARK}"/>`
          : itemMarkup(item)
      }
      // The patch's cup and the start of its cord, not the cord's whole sweep to the corner.
      area={item === 'patch' ? [EYES[1] - 7, EYE_Y - 9, 14, 15] : undefined}
      locked={locked}
      className={className}
      style={style}
    />
  )
}

function BodySnap({
  part,
  setup,
  locked,
  className,
  style,
}: {
  part: string
  setup: (body: IsoBody) => void
  locked?: boolean
  className?: string
  style: CSSProperties
}) {
  const probe = useRef<HTMLSpanElement>(null)
  const [snap, setSnap] = useState('')
  // biome-ignore lint/correctness/useExhaustiveDependencies: `setup` is a new function on every render; the part it sets is `part`
  useEffect(() => {
    const element = probe.current
    if (!element) return
    const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const resolve = (css: string) => {
      element.style.color = css.replace(/var\(--(deep|card)\)/g, 'var(--stationery-$1)')
      if (!pixel) return getComputedStyle(element).color
      pixel.fillStyle = getComputedStyle(element).color
      pixel.fillRect(0, 0, 1, 1)
      const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data
      return `rgb(${r}, ${g}, ${b})`
    }
    const body = createBody(resolve)
    body.setSections({ facts: 40, guesses: 0, doubts: 0, exam: null })
    setup(body)
    // The part alone: the covers, spine and pages stay out of the picture.
    for (const child of body.group.children) child.visible = child.name === part && child.visible
    const frame = Object.assign(document.createElement('canvas'), { width: FRAME.width * DENSITY, height: FRAME.height * DENSITY })
    if (paint(frame, body)) {
      const box = new THREE.Box3()
      for (const child of body.group.children) if (child.visible) box.expandByObject(child)
      const points = [box.min.x, box.max.x].flatMap((x) =>
        [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => toScreen([x, y, z]).map((n) => (n + MARGIN) * DENSITY))),
      )
      const [x0, y0] = [Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1]))]
      const [x1, y1] = [Math.max(...points.map((p) => p[0])), Math.max(...points.map((p) => p[1]))]
      const crop = Object.assign(document.createElement('canvas'), { width: Math.ceil(x1 - x0), height: Math.ceil(y1 - y0) })
      crop.getContext('2d')?.drawImage(frame, x0, y0, crop.width, crop.height, 0, 0, crop.width, crop.height)
      setSnap(`url(${crop.toDataURL()})`)
    }
    body.dispose()
  }, [part])
  return (
    <span
      className={`${stationery.figure} ${className ?? ''}`}
      style={{
        ...style,
        background: locked ? 'var(--silhouette)' : `${snap} center / contain no-repeat`,
        mask: locked ? `${snap} center / contain no-repeat` : undefined,
      }}
      aria-hidden="true"
    >
      <span ref={probe} hidden />
    </span>
  )
}

function CoverSnap({
  markup,
  area,
  locked,
  className,
  style,
}: {
  markup: string
  /** The part to show, as x, y, width and height in the cover's units; unset, all the markup draws. */
  area?: [number, number, number, number]
  locked?: boolean
  className?: string
  style: CSSProperties
}) {
  const [view, setView] = useState('0 0 128 172')
  const silhouette = useId()
  // Measured in a copy laid out off screen: the picture itself may sit in a closed dialog, where nothing has a size.
  useLayoutEffect(() => {
    const probe = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    probe.setAttribute('style', 'position:absolute;visibility:hidden;width:0;height:0')
    const shown = area ? `<rect x="${area[0]}" y="${area[1]}" width="${area[2]}" height="${area[3]}"/>` : markup
    probe.innerHTML = `<g><g transform="${LIVE.plane}">${shown}</g></g>`
    document.body.append(probe)
    const b = (probe.firstElementChild as SVGGElement).getBBox()
    probe.remove()
    if (b.width) setView(`${b.x - 0.5} ${b.y - 0.5} ${b.width + 1} ${b.height + 1}`)
  }, [markup, area])
  return (
    <span className={`${stationery.figure} ${className ?? ''}`} style={style} aria-hidden="true">
      <svg viewBox={view} aria-hidden="true">
        <filter id={silhouette}>
          <feFlood style={{ floodColor: 'var(--silhouette)' }} />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
        <g filter={locked ? `url(#${silhouette})` : undefined}>
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: drawn by components/pupil/drawing.ts, no user text */}
          <g transform={LIVE.plane} dangerouslySetInnerHTML={{ __html: markup }} />
        </g>
      </svg>
    </span>
  )
}
