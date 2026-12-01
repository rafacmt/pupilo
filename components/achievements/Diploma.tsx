'use client'

import { type Ref, useEffect, useRef } from 'react'
import styles from './Diploma.module.css'
import { type DiplomaContent, drawDiploma, MAX_SEALS } from './drawDiploma'

/**
 * A pupil's diploma as one A4 canvas, so the page that prints and the image that is saved are the same drawing.
 * `cover` is an image of the pupil with its seals, such as the one `stillOf` returns. The canvas is named with
 * the diploma's whole text. `ref` gives the canvas, for `toBlob`.
 */
export function Diploma({ cover, ref, ...content }: DiplomaContent & { cover: string; ref?: Ref<HTMLCanvasElement> }) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const { title, body, taught, fact, seals } = content
  const text = [title, body, taught, fact, ...seals.slice(0, MAX_SEALS).map((s) => s.label)].join(' ')

  useEffect(() => {
    const image = new Image()
    image.onload = () => canvas.current && drawDiploma(canvas.current, { title, body, taught, fact, seals }, image)
    image.src = cover
    return () => {
      image.onload = null
    }
  }, [cover, title, body, taught, fact, seals])

  return (
    <canvas
      ref={(node) => {
        canvas.current = node
        if (typeof ref === 'function') ref(node)
        else if (ref) ref.current = node
      }}
      className={styles.sheet}
      role="img"
      aria-label={text}
    />
  )
}
