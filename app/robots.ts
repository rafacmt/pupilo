import type { MetadataRoute } from 'next'

/**
 * Every crawler may read every page, so it sees the noindex of the pages that carry one and a shared link gets its
 * preview. A page blocked here could not show its noindex, and its address could still be listed.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: 'https://usepupilo.com/sitemap.xml' }
}
