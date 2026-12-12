import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { test as base, expect, type Page, type Route } from '@playwright/test'

export type Options = { pupilo: { locale: 'pt' | 'en'; theme: 'light' | 'dark'; width: number } }

type Api = {
  /** Answers one route (`turn`, `answer-key`, `exam`, `search`, `notes`) with `handler`. Any route not faked fails the test. */
  fake: (route: string, handler: (route: Route) => Promise<void> | void) => Promise<void>
  /** Requests a fake answered, by route. */
  calls: string[]
}

type Fixtures = {
  api: Api
  /** Whether this browser starts as one that never stored a pupil (the examples are placed) or as one whose pupils were all deleted. */
  storage: 'examples' | 'empty'
}

export const EXCEPTIONS = join(import.meta.dirname, 'axe-exceptions.json')
export const AXE_RESULTS = join(import.meta.dirname, '..', 'test-results', 'playwright', 'axe')
/** WCAG 2.2 level AA and everything under it. */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

export const test = base.extend<Fixtures & Options>({
  pupilo: [{ locale: 'pt', theme: 'light', width: 1280 }, { option: true }],
  storage: ['examples', { option: true }],
  api: async ({ context }, use) => {
    const unexpected: string[] = []
    const calls: string[] = []
    // Registered first, so it is the last to match: every /api/ request without a fake, and every request that leaves
    // the test server, is refused and fails the test.
    await context.route(
      (url) => url.pathname.startsWith('/api/') || url.hostname !== 'localhost',
      (route) => {
        unexpected.push(`${route.request().method()} ${new URL(route.request().url()).host}${new URL(route.request().url()).pathname}`)
        return route.abort('blockedbyclient')
      },
    )
    await use({
      calls,
      fake: async (name, handler) => {
        await context.route(
          (url) => url.pathname === `/api/${name}`,
          (route) => {
            calls.push(name)
            return handler(route)
          },
        )
      },
    })
    expect(unexpected, 'requests to /api/ without a fake, or off the test server').toEqual([])
  },
  page: async ({ page, pupilo, storage, api }, use) => {
    void api
    await page.clock.setFixedTime(new Date('2026-12-12T12:00:00-03:00'))
    await page.addInitScript(
      ({ preferences, empty }) => {
        if (localStorage.getItem('pupilo.preferences') !== null) return
        localStorage.setItem('pupilo.preferences', preferences)
        if (empty) localStorage.setItem('pupilo.examples', '1')
      },
      {
        preferences: JSON.stringify({ locale: pupilo.locale, theme: pupilo.theme, motion: 'reduce', settingsOffered: true }),
        empty: storage === 'empty',
      },
    )
    // The machine's installed voices change the voice screen; every run gets the same two.
    await page.addInitScript(() => {
      if (!('speechSynthesis' in window)) return
      const voices = ['pt-BR', 'en-US'].map((lang) => ({ lang, name: lang, localService: true, default: false, voiceURI: lang }))
      speechSynthesis.getVoices = () => voices as unknown as SpeechSynthesisVoice[]
    })
    await use(page)
  },
})

export { expect }

/** Waits for the fonts and the images, then records the screen: its accessibility tree, its axe violations and, with a baseline folder, its image. */
export async function capture(page: Page, screen: string, { image = true } = {}) {
  const info = test.info()
  const { theme } = (info.project.use as Options).pupilo
  await page.evaluate(async () => {
    await document.fonts.ready
    // A lazy image below the fold never loads by itself, so its decode would wait forever.
    await Promise.all(
      [...document.images].map((img) => {
        img.loading = 'eager'
        return img.decode().catch(() => undefined)
      }),
    )
  })

  // The tree does not change with the theme, so one theme records it.
  if (theme === 'light') await expect(page.locator('body'), 'accessibility tree').toMatchAriaSnapshot({ name: `${screen}.aria.yml` })

  const found = [...new Set((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((v) => v.id))].sort()
  const updating = info.config.updateSnapshots === 'all' || info.config.updateSnapshots === 'changed'
  if (updating) {
    mkdirSync(AXE_RESULTS, { recursive: true })
    writeFileSync(join(AXE_RESULTS, `${screen}@${info.project.name}.json`), JSON.stringify({ screen, project: info.project.name, rules: found }))
  } else {
    const listed: Record<string, Record<string, string[]>> = JSON.parse(readFileSync(EXCEPTIONS, 'utf8'))
    const expected = Object.entries(listed[screen] ?? {})
      .filter(([, projects]) => projects.includes(info.project.name))
      .map(([rule]) => rule)
      .sort()
    expect(found, `axe violations of "${screen}" against ${EXCEPTIONS}`).toEqual(expected)
  }

  if (image && process.env.PUPILO_BASELINE) await expect(page).toHaveScreenshot(`${screen}.png`, { fullPage: true })
}
