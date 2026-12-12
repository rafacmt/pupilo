import { type ReactElement, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { post } from '../../lib/api'
import { FromMaterial } from './FromMaterial'

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useEffect: vi.fn(),
  useRef: vi.fn(),
  useState: vi.fn(),
}))
vi.mock('../../lib/api', () => ({ post: vi.fn() }))
let locale: 'en' | 'pt' = 'en'
vi.mock('../../lib/i18n', () => ({ useText: (text: { en: unknown; pt: unknown }) => text[locale] }))

it('ignores a late read of a URL that has since changed', async () => {
  const state: unknown[] = []
  let index = 0
  vi.mocked(useState).mockImplementation((initial?: unknown) => {
    const i = index++
    if (!(i in state)) state[i] = initial
    return [
      state[i],
      (value: unknown) => {
        state[i] = value
      },
    ]
  })
  vi.mocked(useRef).mockReturnValue({ current: null })

  const render = () => {
    index = 0
    return FromMaterial({ onReady: vi.fn() })
  }
  type LinkInput = ReactElement<{ onChange: (event: { target: { value: string } }) => void }>
  type LinkForm = ReactElement<{ onSubmit: (event: { preventDefault: () => void }) => void; children: [LinkInput] }>
  const form = (): LinkForm => render().props.children[0]
  const changeUrl = (value: string) => form().props.children[0].props.onChange({ target: { value } })
  const submit = () => form().props.onSubmit({ preventDefault: vi.fn() })

  const first = Promise.withResolvers<{ title: string; words: number; pdf: boolean; topic: string }>()
  vi.mocked(post).mockReturnValueOnce(first.promise).mockResolvedValueOnce({ title: 'Current page', words: 100, pdf: false, topic: 'New topic' })

  changeUrl('https://example.com/old')
  submit()
  const signal = vi.mocked(post).mock.calls[0][2]
  changeUrl('https://example.com/current')
  expect(signal?.aborted).toBe(true)
  submit()
  await vi.mocked(post).mock.results[1].value

  first.resolve({ title: 'Old page', words: 100, pdf: false, topic: 'Old topic' })
  await first.promise
  const markup = renderToStaticMarkup(render())
  expect(markup).toContain('Current page')
  expect(markup).not.toContain('Old page')
})

it.each([
  ['en', 'The full link goes to Firecrawl, including any query parameters.'],
  ['pt', 'O link completo vai para o Firecrawl, inclusive o que vem depois de “?”.'],
] as const)('shows the %s Firecrawl disclosure and ties it to the link field before any request', (language, disclosure) => {
  locale = language
  vi.mocked(useState).mockImplementation((initial?: unknown) => [initial, vi.fn()])
  vi.mocked(useRef).mockReturnValue({ current: null })

  const markup = renderToStaticMarkup(FromMaterial({ onReady: vi.fn() }))
  const describedBy = markup.match(/<input[^>]*aria-describedby="([^"]+)"/)?.[1]
  expect(describedBy).toBeTruthy()
  expect(markup).toContain(`id="${describedBy}" class="muted small">${disclosure}`)
})
