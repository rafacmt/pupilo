import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { bnccFor, bnccGaps } from '../../lib/bncc'
import { BnccList } from './BnccList'

it('renders only the BNCC codes for class topics and missed questions', () => {
  for (const codes of [bnccFor('Estações do ano'), bnccGaps(['Por que existe o inverno?'])]) {
    expect(renderToStaticMarkup(createElement(BnccList, { codes }))).toMatch(/^<ul[^>]*><li>EF08CI13<\/li><\/ul>$/)
  }
})
