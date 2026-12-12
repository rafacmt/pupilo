import { type NextRequest, NextResponse } from 'next/server'

/** On escola.* the root and every page outside `/escola` open the school side: `/` serves `/escola`. */
export function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  const { pathname } = request.nextUrl
  if (!host.startsWith('escola.') || pathname === '/escola' || pathname.startsWith('/escola/')) return
  return NextResponse.rewrite(new URL(`/escola${pathname === '/' ? '' : pathname}`, request.url))
}

export const config = {
  matcher: ['/((?!api|_next|icons|og|llms.txt|robots.txt|sitemap.xml|manifest.webmanifest|favicon.ico|apple-icon.png|opengraph-image).*)'],
}
