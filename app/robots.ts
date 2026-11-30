import type { MetadataRoute } from 'next'

/** Every crawler is asked to stay out of every page, as the pages' own noindex says too. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } }
}
