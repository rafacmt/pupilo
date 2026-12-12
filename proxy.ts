import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { type NextRequest, NextResponse } from 'next/server'

const markdownPages = new Set(['/', '/app', '/about', '/teacher'])

function prefersMarkdown(accept: string): boolean {
  const quality = new Map<string, number>()
  for (const item of accept.split(',')) {
    const [type, ...params] = item
      .toLowerCase()
      .split(';')
      .map((part) => part.trim())
    const q = params.find((param) => param.startsWith('q='))
    const weight = q === undefined ? 1 : Number(q.slice(2))
    if (weight >= 0 && weight <= 1) quality.set(type, Math.max(quality.get(type) ?? 0, weight))
  }
  const markdown = quality.get('text/markdown') ?? 0
  const html = quality.get('text/html') ?? quality.get('text/*') ?? quality.get('*/*') ?? 0
  return markdown > 0 && markdown >= html
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  const { pathname } = request.nextUrl
  if (host.startsWith('escola.')) {
    if (pathname === '/escola' || pathname.startsWith('/escola/')) return
    return NextResponse.rewrite(new URL(`/escola${pathname === '/' ? '' : pathname}`, request.url))
  }
  if (!markdownPages.has(pathname)) return
  if ((request.method !== 'GET' && request.method !== 'HEAD') || !prefersMarkdown(request.headers.get('accept') ?? ''))
    return NextResponse.next({ headers: { Vary: 'Accept' } })
  const markdown = await readFile(join(process.cwd(), 'public/llms.txt'), 'utf8')
  return new Response(request.method === 'HEAD' ? null : markdown, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', Vary: 'Accept', 'X-Robots-Tag': 'noindex, nofollow' },
  })
}

export const config = {
  matcher: [
    '/((?!api|_next|icons|og|\\.well-known(?:/|$)|openapi\\.json$|llms.txt|robots.txt|sitemap.xml|manifest.webmanifest|favicon.ico|apple-icon.png|opengraph-image).*)',
  ],
}
