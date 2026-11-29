'use client'

import { useEffect } from 'react'
import { reducedMotion } from '../../lib/preferences'

/**
 * Turns on the page's scroll reveals. Every `[data-reveal]` block is visible by default; with motion allowed, the
 * ones still below the screen are hidden and marked `data-seen` as they come into view, which plays their entrance
 * once. With reduced motion, or before this runs, the page reads in full.
 */
export function Reveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-site]')
    if (!root || reducedMotion()) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          ;(entry.target as HTMLElement).dataset.seen = 'in'
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    for (const block of root.querySelectorAll<HTMLElement>('[data-reveal]')) {
      if (block.getBoundingClientRect().top < innerHeight) block.dataset.seen = 'still'
      else observer.observe(block)
    }
    root.dataset.ready = ''
    return () => observer.disconnect()
  }, [])

  return null
}
