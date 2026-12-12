import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { SCHOOL } from '../../components/site/documents'
import { Landing } from '../../components/site/Landing'
import nextConfig from '../../next.config'
import School from './page'

it('renders the available class workflow and links to the planned prices without JavaScript', () => {
  const html = renderToStaticMarkup(School())
  expect(html).toContain('<h1>Pupilo Escola</h1>')
  expect(html).toContain('A demonstração ainda não tem um painel')
  expect(html).toContain('href="https://usepupilo.com/teacher"')
  expect(html).toContain('href="/precos"')
})

it('keeps the English class exam action on the same origin as the pupil shelf', () => {
  expect(SCHOOL.en.actions).toContainEqual({ href: 'https://usepupilo.com/teacher', label: 'Create a class test' })
})

it('links to the school page and labels the example lesson visibly on the landing page', () => {
  const html = renderToStaticMarkup(createElement(Landing))
  expect(html).toContain('href="/escola"')
  expect(html).toMatch(/>(Example lesson|Aula de exemplo)<\/p>/)
})

it('redirects only the school host’s root to the school page', async () => {
  expect(await nextConfig.redirects?.()).toContainEqual({
    source: '/',
    destination: '/escola',
    permanent: false,
    has: [{ type: 'host', value: 'escola\\.usepupilo\\.com' }],
  })
})
