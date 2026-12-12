import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { Landing } from './Landing'

it('links to the school page and labels the example lesson visibly on the landing page', () => {
  const html = renderToStaticMarkup(createElement(Landing))
  expect(html).toContain('href="https://escola.usepupilo.com/"')
  expect(html).toMatch(/>(Example lesson|Aula de exemplo)<\/p>/)
})
