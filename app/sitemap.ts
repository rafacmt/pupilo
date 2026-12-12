import type { MetadataRoute } from 'next'

const SITE = 'https://usepupilo.com'

/** The pages a visitor or an agent can open without any pupil of their own. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/app', '/about', '/teacher', '/escola', '/precos', '/termos', '/privacidade'].map((path) => ({ url: `${SITE}${path}` }))
}
