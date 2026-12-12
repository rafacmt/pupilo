import { readFile } from 'node:fs/promises'
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { NextRequest } from 'next/server'
import { expect, test } from 'vitest'
import { config, proxy } from './proxy'

test.each(['text/markdown', 'Text/Markdown;q=0.8, text/html;q=0.5'])('serves the local Markdown for %s', async (accept) => {
  const response = await proxy(new NextRequest('https://example.invalid/teacher', { headers: { accept } }))
  if (!response) throw new Error('Expected a Markdown response')
  expect(response.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
  expect(response.headers.get('vary')).toBe('Accept')
  expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow')
  expect(await response.text()).toBe(await readFile('public/llms.txt', 'utf8'))
})

test.each(['text/html', '*/*', 'text/markdown;q=0, text/html', 'text/markdown;q=0.4, text/html', 'application/json; note=text/markdown'])(
  'preserves normal routing for %s while varying on Accept',
  async (accept) => {
    const response = await proxy(new NextRequest('https://example.invalid/', { headers: { accept } }))
    expect(response?.headers.get('x-middleware-next')).toBe('1')
    expect(response?.headers.get('vary')).toBe('Accept')
  },
)

test('HEAD negotiates Markdown without a body; POST still goes to Next', async () => {
  const headers = { accept: 'text/markdown' }
  const head = await proxy(new NextRequest('https://example.invalid/', { method: 'HEAD', headers }))
  if (!head) throw new Error('Expected a Markdown response')
  expect(head.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
  expect(head.body).toBeNull()
  const post = await proxy(new NextRequest('https://example.invalid/', { method: 'POST', headers }))
  expect(post?.headers.get('x-middleware-next')).toBe('1')
})

test.each([
  ['/', '/escola'],
  ['/app', '/escola/app'],
  ['/classes', '/escola/classes'],
])('rewrites Escola %s to %s even when Markdown is accepted', async (path, destination) => {
  const host = 'escola.example.invalid'
  const response = await proxy(new NextRequest(`https://${host}${path}`, { headers: { host, accept: 'text/markdown' } }))
  expect(response?.headers.get('x-middleware-rewrite')).toBe(`https://${host}${destination}`)
})

test('leaves Escola routes and non-Markdown pages on the main host alone', async () => {
  const host = 'escola.example.invalid'
  const accept = 'text/markdown'
  expect(await proxy(new NextRequest(`https://${host}/escola`, { headers: { host, accept } }))).toBeUndefined()
  expect(await proxy(new NextRequest('https://example.invalid/settings', { headers: { accept } }))).toBeUndefined()
})

test.each([
  '/.well-known/api-catalog',
  '/.well-known/agent-skills/pupilo/SKILL.md',
  '/.well-known/mcp/server-card.json',
  '/openapi.json',
  '/llms.txt',
  '/robots.txt',
  '/sitemap.xml',
])('serves discovery path %s without running the Escola rewrite', (path) => {
  const url = `https://escola.example.invalid${path}`
  expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url })).toBe(false)
  expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: 'https://escola.example.invalid/classes' })).toBe(true)
})
