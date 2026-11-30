// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { DEFAULTS, PREFERENCES_KEY } from './preferences'
import { newPupil } from './pupils'
import { usePreferences, usePupils } from './storage'

const KEY = 'pupilo.pupils'
const tico = newPupil('p1', 'Tico', 'Fases da Lua', 'orange')
const nina = newPupil('p2', 'Nina', 'Fotossíntese', 'blue')

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.motion
  delete document.documentElement.dataset.text
})

it('starts with no pupils in a browser that stored none', () => {
  const { result } = renderHook(() => usePupils())
  expect(result.current[0]).toEqual([])
})

it('reads the pupils this browser stored', () => {
  localStorage.setItem(KEY, JSON.stringify([tico]))
  const { result } = renderHook(() => usePupils())
  expect(result.current[0]).toEqual([tico])
})

it('stores a change and shows it in every place that reads the pupils', () => {
  const first = renderHook(() => usePupils())
  const second = renderHook(() => usePupils())
  act(() => first.result.current[1]((pupils) => [...pupils, tico]))
  act(() => first.result.current[1]((pupils) => [...pupils, nina]))
  expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toEqual([tico, nina])
  expect(second.result.current[0]).toEqual([tico, nina])
})

it('reads again when another tab changes the pupils', () => {
  const { result } = renderHook(() => usePupils())
  act(() => {
    localStorage.setItem(KEY, JSON.stringify([nina]))
    dispatchEvent(new Event('storage'))
  })
  expect(result.current[0]).toEqual([nina])
})

it('gives the default preferences when none or a broken value is stored', () => {
  expect(renderHook(() => usePreferences()).result.current[0]).toEqual(DEFAULTS)
  localStorage.setItem(PREFERENCES_KEY, '{broken')
  expect(renderHook(() => usePreferences()).result.current[0]).toEqual(DEFAULTS)
})

it('stores one preference, keeps the others and applies each to the page at once', () => {
  const { result } = renderHook(() => usePreferences())
  act(() => result.current[1]({ motion: 'reduce' }))
  act(() => result.current[1]({ text: 2 }))
  act(() => result.current[1]({ theme: 'dark' }))
  expect(result.current[0]).toEqual({ theme: 'dark', motion: 'reduce', text: 2 })
  expect(JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? '')).toEqual({ theme: 'dark', motion: 'reduce', text: 2 })
  expect(document.documentElement.dataset).toMatchObject({ theme: 'dark', motion: 'reduce', text: '2' })
})

it('removes a preference from the page when it goes back to its default', () => {
  const { result } = renderHook(() => usePreferences())
  act(() => result.current[1]({ theme: 'light', motion: 'reduce', text: 3 }))
  act(() => result.current[1](DEFAULTS))
  expect(document.documentElement.dataset.theme).toBeUndefined()
  expect(document.documentElement.dataset.motion).toBeUndefined()
  expect(document.documentElement.dataset.text).toBeUndefined()
})
