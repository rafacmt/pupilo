import type { NextConfig } from 'next'

/**
 * The page may load scripts, styles and fonts only from this origin. Inline scripts stay allowed for the
 * preferences script in `app/layout.tsx` and Next's own hydration data. Images may come from any https host,
 * because a source's picture is that site's `og:image`. Requests go to this origin and, for Pupilo Escola, to the
 * Supabase project. No page may be framed.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${process.env.NEXT_PUBLIC_SUPABASE_URL ? ` ${process.env.NEXT_PUBLIC_SUPABASE_URL}` : ''}`,
  "media-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
]

/** Where an agent finds the site in Markdown, the API catalog and the skill, on every page. */
const DISCOVERY_LINKS = [
  '</llms.txt>; rel="describedby"; type="text/markdown"',
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</openapi.json>; rel="service-desc"; type="application/openapi+json"',
  '</.well-known/agent-skills/index.json>; rel="describedby"; type="application/json"',
  '</.well-known/mcp/server-card.json>; rel="describedby"; type="application/json"',
  '</sitemap.xml>; rel="sitemap"',
].join(', ')

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      { source: '/((?!api/).*)', headers: [{ key: 'Link', value: DISCOVERY_LINKS }] },
      { source: '/llms.txt', headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }] },
      { source: '/openapi.json', headers: [{ key: 'Content-Type', value: 'application/openapi+json' }] },
      { source: '/.well-known/api-catalog', headers: [{ key: 'Content-Type', value: 'application/linkset+json' }] },
      { source: '/.well-known/agent-skills/:path*.md', headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }] },
    ]
  },
  async redirects() {
    return [
      { source: '/site', destination: '/', permanent: true },
      { source: '/me', destination: '/progress', permanent: true },
      { source: '/preferences', destination: '/settings', permanent: true },
      { source: '/privacy', destination: '/settings/privacy', permanent: true },
      { source: '/settings/about', destination: '/about', permanent: true },
      { source: '/settings/class', destination: '/teacher', permanent: true },
      { source: '/pupils/:id/notebook', destination: '/pupils/:id?caderno=fatos', permanent: true },
      { source: '/pupils/:id/exams', destination: '/pupils/:id?caderno=provas', permanent: true },
      { source: '/pupils/:id/diploma', destination: '/pupils/:id?caderno=diploma', permanent: true },
      { source: '/pupils/:id/settings', destination: '/pupils/:id', permanent: true },
    ]
  },
}

export default nextConfig
