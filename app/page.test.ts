import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { COPY } from '../components/site/copy'
import Site, { metadata } from './page'
import Pricing, { metadata as pricingMetadata } from './precos/page'

it('renders one Brazilian Portuguese heading and the product explanation without JavaScript', () => {
  const html = renderToStaticMarkup(Site())
  expect(html).toContain('lang="pt-BR"')
  expect(html.match(/<h1\b/g)).toHaveLength(1)
  expect(html).toContain(COPY.pt.title)
  expect(html).toContain(COPY.pt.lead)
})

it('describes the app as free structured data and cites the research in the hero', () => {
  const html = renderToStaticMarkup(Site())
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? '{}')
  expect(data['@graph'].map((node: { '@type': string }) => node['@type'])).toEqual(['WebApplication', 'Organization'])
  expect(data['@graph'][0].offers.price).toBe('0')
  expect(html).toContain(COPY.pt.sources.label)
  expect(html).toContain('https://journals.sagepub.com/doi/abs/10.3102/0034654307309920')
})

it('uses the same primary URL for the canonical and social preview', () => {
  expect(metadata.alternates?.canonical).toBe('https://usepupilo.com/')
  expect(metadata.openGraph?.url).toBe(metadata.alternates?.canonical)
  expect(metadata.openGraph?.locale).toBe('pt_BR')
})

it('advertises the landing page’s Markdown alternate', () => {
  expect(metadata.alternates?.types?.['text/markdown']).toBe('/llms.txt')
})

it('renders the published pricing and describes it in the social preview', () => {
  const html = renderToStaticMarkup(Pricing())
  expect(html).toContain('<h1>Preços</h1>')
  expect(html).toContain('Previsto: R$ 4 por aluno por mês')
  expect(pricingMetadata.description).toContain('preços previstos')
  expect(pricingMetadata.alternates?.canonical).toBe('https://usepupilo.com/precos')
  expect(pricingMetadata.openGraph?.url).toBe(pricingMetadata.alternates?.canonical)
})
