import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Card } from './Card'
import { Section } from './Section'

// `children` is required, and passed as createElement's third argument.
const card = () => createElement(Card, { title: 'Por área' } as Parameters<typeof Card>[0], 'corpo')

describe('Card', () => {
  it('titles itself with an h2 on its own', () => {
    expect(renderToStaticMarkup(card()).match(/<h\d/g)).toEqual(['<h2'])
  })

  it('titles itself with an h3 inside a Section, under the section’s h2', () => {
    const html = renderToStaticMarkup(createElement(Section, { title: 'Como você ensina' } as Parameters<typeof Section>[0], card()))
    expect(html.match(/<h\d/g)).toEqual(['<h2', '<h3'])
  })
})
