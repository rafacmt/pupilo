import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { ACHIEVEMENTS } from '../../lib/achievements'
import { Diploma } from './Diploma'

it('names only the seals printed on the diploma', () => {
  const seals = ACHIEVEMENTS.slice(0, 7).map(({ id, name }) => ({ id, tier: 1 as const, label: name }))
  const image = renderToStaticMarkup(createElement(Diploma, { title: 'Diploma', body: 'Pip', taught: 'Teacher', fact: 'Lesson', cover: '', seals }))
  expect(image).toContain(seals[5].label)
  expect(image).not.toContain(seals[6].label)
})
