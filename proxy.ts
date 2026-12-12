import type { NextRequest } from 'next/server'

/**
 * An agent that asks for `text/markdown` gets the site described in Markdown, `llms.txt`, instead of the HTML page.
 * Only the pages in the sitemap have that answer.
 */
export async function proxy(request: NextRequest) {
  if (!request.headers.get('accept')?.includes('text/markdown')) return
  const markdown = await fetch(new URL('/llms.txt', request.url))
  return new Response(markdown.body, {
    status: markdown.status,
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', Vary: 'Accept' },
  })
}

export const config = { matcher: ['/', '/app', '/about', '/teacher'] }
