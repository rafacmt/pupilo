import { defineConfig, devices } from '@playwright/test'
import type { Options } from './e2e/fixtures'

/**
 * Browser tests against the production build (`npm run build` first), on port 3210, with every `/api/` request faked
 * or failed by `e2e/fixtures.ts`. One project per language, theme and width, all with reduced motion.
 * `PUPILO_BASELINE`, a folder outside the repository, turns on the screen images: compared against it, or written to it
 * with `--update-snapshots`.
 */
const LOCALES = ['pt', 'en'] as const
const THEMES = ['light', 'dark'] as const
const WIDTHS = [375, 1280] as const

export default defineConfig<Options>({
  testDir: 'e2e',
  outputDir: 'test-results/playwright',
  globalTeardown: './e2e/teardown.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 60_000,
  expect: {
    toMatchAriaSnapshot: { pathTemplate: '{testDir}/aria/{projectName}/{arg}{ext}' },
    toHaveScreenshot: { pathTemplate: `${process.env.PUPILO_BASELINE ?? 'test-results/no-baseline'}/{projectName}/{arg}{ext}`, animations: 'disabled' },
  },
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:3210', timezoneId: 'America/Sao_Paulo', reducedMotion: 'reduce', serviceWorkers: 'block' },
  projects: LOCALES.flatMap((locale) =>
    THEMES.flatMap((theme) =>
      WIDTHS.map((width) => ({
        name: `${locale}-${theme}-${width}`,
        use: {
          locale: locale === 'pt' ? 'pt-BR' : 'en-US',
          colorScheme: theme,
          viewport: { width, height: width < 900 ? 812 : 800 },
          isMobile: false,
          pupilo: { locale, theme, width },
        },
      })),
    ),
  ),
  webServer: {
    command: 'npx next start -p 3210',
    url: 'http://localhost:3210',
    reuseExistingServer: false,
    timeout: 60_000,
    // Shows the source search, whose route the tests fake; the server never uses this value.
    env: { FIRECRAWL_API_KEY: 'e2e-placeholder' },
  },
})
