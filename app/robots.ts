import type { MetadataRoute } from 'next'

/** Every crawler may read every page. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: 'https://usepupilo.com/sitemap.xml' }
}
