import type { Page, Route } from '@playwright/test'
import { linesFor } from '../lib/core/lines'
import { capture, expect, type Options, test } from './fixtures'

/** Pages reached by their address alone, each waited on until its main heading shows. */
const PAGES: [screen: string, path: string][] = [
  ['landing', '/'],
  ['shelf', '/app'],
  ['progress-overview', '/progress/overview'],
  ['progress-achievements', '/progress/achievements'],
  ['progress-badges', '/progress/badges'],
  ['progress-levels', '/progress/levels'],
  ['progress-teaching', '/progress/teaching'],
  ['settings-appearance', '/settings/appearance'],
  ['settings-voice', '/settings/voice'],
  ['settings-study', '/settings/study'],
  ['settings-data', '/settings/data'],
  ['settings-privacy', '/settings/privacy'],
  ['settings-dev', '/settings/dev'],
  ['teacher', '/teacher'],
  ['about', '/about'],
  ['not-found', '/no-such-page'],
  ['pricing', '/precos'],
  ['privacy-policy', '/privacidade'],
  ['terms', '/termos'],
  ['class-incomplete', '/class'],
  // A class link's fragment is read in the browser only; the join screen shows before any route is called.
  ['class-join', '/class#prova=e2e-sealed-exam-placeholder&assunto=Fases%20da%20Lua'],
  // The example with an exam taken and open doubts from an earlier day: the result and the doubt card show.
  ['lesson', '/pupils/exemplo-lua'],
  ['lesson-new', '/pupils/exemplo-juros'],
  ['notebook-facts', '/pupils/exemplo-lua?caderno=fatos'],
  ['notebook-exams', '/pupils/exemplo-lua?caderno=provas'],
  ['notebook-map', '/pupils/exemplo-lua?caderno=mapa'],
  ['sheet', '/pupils/exemplo-lua/sheet'],
]

for (const [screen, path] of PAGES) {
  test(screen, async ({ page }) => {
    await page.goto(path)
    await expect(page.locator('h1').first()).toBeVisible()
    await capture(page, screen)
  })
}

test.describe('first run', () => {
  test.use({ storage: 'empty' })
  test('first-run', async ({ page }) => {
    await page.goto('/app')
    await expect(page.getByRole('main')).toBeVisible()
    await capture(page, 'first-run')
  })
})

/** The text of the project's language. */
const say = (pt: string, en: string) => ((test.info().project.use as Options).pupilo.locale === 'pt' ? pt : en)
const wide = () => (test.info().project.use as Options).pupilo.width >= 1280

async function openMenu(page: Page, item: [string, string]) {
  await page.goto('/pupils/exemplo-lua')
  await page.getByRole('button', { name: say('Mais opções de Minguante', 'More options for Crescent') }).click()
  await page.getByRole('menuitem', { name: say(...item) }).click()
}

/** Each modal open, by what opens it, waited on until it shows. */
const MODALS: [screen: string, open: (page: Page) => Promise<void>][] = [
  [
    'modal-create',
    async (page) => {
      await page.goto('/app')
      await page.getByRole('button', { name: say('Criar um pupilo', 'Create a pupil') }).click()
    },
  ],
  ['modal-sources', (page) => openMenu(page, ['Buscar fontes', 'Find sources'])],
  ['modal-rename', (page) => openMenu(page, ['Renomear', 'Rename'])],
  [
    'modal-accessories',
    async (page) => {
      // The menu offers accessories once a badge released one: this badge releases the reading glasses.
      await page.addInitScript(() => localStorage.setItem('pupilo.badges', JSON.stringify({ personal: ['facts-2'] })))
      await openMenu(page, ['Acessórios', 'Accessories'])
    },
  ],
  ['modal-delete', (page) => openMenu(page, ['Apagar', 'Delete'])],
  [
    'modal-drawing',
    async (page) => {
      await page.goto('/pupils/exemplo-lua')
      await page.getByRole('button', { name: say('Desenhar', 'Draw') }).click()
    },
  ],
  [
    'modal-tour',
    async (page) => {
      await page.goto('/about')
      await page.getByRole('button', { name: say('Ver a demonstração', 'Watch the demo') }).click()
    },
  ],
]

for (const [screen, open] of MODALS) {
  test(screen, async ({ page }) => {
    await open(page)
    await expect(page.getByRole('dialog').last()).toBeVisible()
    await capture(page, screen)
  })
}

test('modal-pupils', async ({ page }) => {
  test.skip(wide(), 'The pupils sheet opens from the bar below 900px.')
  await page.goto('/app')
  await page.getByRole('button', { name: say('Pupilos', 'Pupils') }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await capture(page, 'modal-pupils')
})

/** A sealed exam that only these tests can open: the fake exam route answers every question. */
const SEALED = 'e2e-sealed-exam'

/** One graded question with no criterion: the pupil answers the first three from fact 1 and does not know the rest. */
async function answer(route: Route) {
  const { index, notebook } = route.request().postDataJSON() as { index: number; notebook: { n: number; text: string }[] }
  const locale = (test.info().project.use as Options).pupilo.locale
  const right = index < 3
  const question = say(`Pergunta de teste ${index + 1}?`, `Test question ${index + 1}?`)
  const examiner = say('Especialista de teste', 'Test expert')
  const graded = {
    examiner,
    question,
    alternatives: notebook.slice(0, 3).map((f) => ({ fact: f.n, text: f.text })),
    marked: right ? [notebook[0].n] : [],
    answer: right ? notebook[0].text : linesFor(locale).DONT_KNOW,
    right,
  }
  const lines = [{ step: { kind: 'asked', examiner, question } }, { step: { kind: 'looked', facts: graded.marked } }, { done: graded }]
  await route.fulfill({ contentType: 'application/x-ndjson', body: lines.map((l) => `${JSON.stringify(l)}\n`).join('') })
}

async function startExam(page: Page) {
  await page.goto('/pupils/exemplo-juros')
  await page.getByRole('button', { name: say('Testar', 'Test') }).click()
  await page.getByRole('button', { name: say('Pular', 'Skip') }).click()
}

test('exam-running', async ({ page, api }) => {
  await api.fake('answer-key', (route) => route.fulfill({ json: { sealed: SEALED } }))
  // Held: the pupil stays on its first question while the screen is recorded.
  await api.fake('exam', () => new Promise(() => {}))
  await startExam(page)
  await expect.poll(() => api.calls).toContain('exam')
  await capture(page, 'exam-running')
})

test('exam-result', async ({ page, api }) => {
  test.setTimeout(90_000)
  await api.fake('answer-key', (route) => route.fulfill({ json: { sealed: SEALED } }))
  await api.fake('exam', answer)
  await startExam(page)
  await expect.poll(() => api.calls.filter((c) => c === 'exam').length, { timeout: 60_000 }).toBe(6)
  await expect(page.getByRole('region', { name: say('Dúvida 1 de 3', 'Question 1 of 3') })).toBeVisible({ timeout: 30_000 })
  // The pupil shrinks once the conversation is long; the image waits for it.
  await expect(page.locator('[data-compact]')).toBeAttached()
  await capture(page, 'exam-result')
})
