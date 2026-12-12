import { expect, it } from 'vitest'
import sitemap from './sitemap'

it('lists the public school entry without dropping the pricing and policy pages', () => {
  const urls = sitemap().map(({ url }) => url)
  expect(urls).toEqual(
    expect.arrayContaining([
      'https://usepupilo.com/escola',
      'https://usepupilo.com/precos',
      'https://usepupilo.com/termos',
      'https://usepupilo.com/privacidade',
    ]),
  )
})
