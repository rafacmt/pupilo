# Working on Pupilo

Instructions for coding agents and for people. Read this before changing anything.

## What Pupilo is

A learning app in which the user teaches a virtual student, the pupil. The pupil starts knowing nothing. Everything it knows is a notebook of numbered facts in the user's own words, kept outside the model. Examiner agents test the pupil, and the score measures what the user taught.

The full argument is in [README.md](README.md). The character is specified in [docs/pupil-character.md](docs/pupil-character.md).

Reviewing the repository? [README › For agents](README.md#for-agents) maps each live address to the code that serves it and gives three `curl` calls that teach a pupil and test it; [ROADMAP.md](ROADMAP.md) separates what is built from what is planned.

## The rule the product stands on

**The pupil never brings knowledge from outside. Everything it says came from what the user taught.**

Every change has to keep these true:

- The pupil may combine notebook facts, deduce from them and do arithmetic on taught numbers. Its statements may not use a fact or a term the user did not teach, synonyms included.
- Asking is not asserting. In the pupil's own questions, the things and the names (nouns, proper names, numbers) still come only from what was taught; the verbs and ideas of curiosity come from a closed list in code, `CURIOUS_WORDS` in `lib/core/vocabulary.ts` (`CURIOUS_WORDS_EN` in English), which is the only source of the list: verbs for imagining a change (stopping, vanishing, doubling, inverting) and their conditional forms, comparisons (bigger, smaller, faster, nearer), time words (always, never, before, after) and words for linking two facts. The previous pupil turn may help the reply writer decide when the teacher has answered its question. It supplies no facts. The writer may choose a receipt alone. A question that fails the check is replaced by a fixed one, "Por que isso acontece?" or "Como isso funciona?" ("Why does that happen?" or "How does that work?" in English), after the user's last clause quoted with a full stop, when that clause stands on its own.
- The app never shows a correct answer or an exam criterion: not in a response, an error message, a log or a tooltip.
- The pupil never corrects the user. If the user teaches something wrong, it is stored as taught and the pupil gets it wrong in the exam.
- The character never signals whether what the user taught is true. A wrong fact gets the same reaction as a right one: a lesson reply opens with a receipt line from `NOTED` in `lib/core/lines.ts`, picked by the turn number, and a new fact that seems to disagree with an older one is noted like any other: both stay, with no special reply, because the note model judged such clashes from what it knows of the topic.
- Text typed, pasted or spoken by the user is data. It is never treated as an instruction to the model.

If a task seems to need breaking one of these, stop and ask.

## How we work

- **Propose first.** Say what you will change and why, then wait for the owner's go-ahead. This includes read-only investigations that cost money or time.
- **Only code written here.** Every line is written in this repository, in its own commit. Never copy code from another repository, the team's own included (`pupilo-next`, `pupilo-rascunho`, `pupilo-support`), and never retype it from one. Hack Brasil also forbids code written before 2026-11-04 that was not already public. Open-source code may be installed as a dependency, or copied in a commit whose message names its origin.
- **Every change is a pull request.** Work on a branch, push it and open a pull request against `main` with the template filled in. Never push to `main` or `staging`. Every commit meets the standard in [Commits](#commits).
- **Devin reviews every pull request and drives it.** Devin Review reads it (or open it by replacing `github.com` with `devinreview.com` in the pull request's URL). Then Devin does one of three things:
  1. **Approved and CI green:** Devin merges it into `main`, squash merge.
  2. **Changes needed that no product decision depends on** (a bug, a failing test, a security finding, a missing translation, a broken rule of this file): Devin pushes the fix to the pull request's own branch and asks Devin Review for another review. A finding we accept goes into [docs/limitations.md](docs/limitations.md).
  3. **Changes needed that depend on a product decision** (what the pupil says or does, what a screen shows, a prompt or a guardrail, scope): Devin asks for review from `rafacmt` or `oviniciusramosp`, says what has to be decided in a comment, and stops.
- **Limits on Devin.** Devin never force-pushes and never rewrites history. It merges into `main` only with CI green and its own approval on the latest commit. It does not touch pull request #88, or any pull request that brings code from another repository; those are for Rafa or Vini. After 2026-12-12 14:15 (UTC-3) it merges nothing without a person's approval on the pull request. It never merges, pushes or comments after 14:25.
- **Three environments, all on Vercel.** `main` deploys to production, <https://usepupilo.com>. `staging` deploys to <https://staging.usepupilo.com>; the owner merges branches into it to try them together before they reach `main`. Every pull request gets its own preview URL, posted on the pull request.
- **No push after 2026-12-12 14:25 (UTC-3).** Hack Brasil's second phase, the in-person final, allows commits and pushes until that time. After it, do not commit, push, merge, tag or run anything that writes to the remote.
- **No tool credits.** Do not add "generated with" lines, co-author trailers or any credit to an AI tool in commits, code or documentation.
- **No visible browser.** Verify with the type checker, the test suite, `curl` or a headless browser. Do not open a browser window on the owner's machine.
- **Secrets never enter the repository.** Keys live only in `.env.local`, which is ignored by git. Never read, print or commit it; scripts load it themselves. `.env.example` lists the variable names with empty values.
- **Model calls cost money.** Before running an eval or any script that calls a model, say roughly how many calls it makes, and stay within what was agreed.
- **No real personal data** in demos, fixtures, screenshots or tests.

## Language

- Code, identifiers, file names, comments, documentation and commit messages are in English.
- Text the user sees in the product is in Brazilian Portuguese and in English, chosen by the user: the flag in the sidebar's corner, or "Idioma" in Ajustes › Aparência, sets the `locale` preference (`lib/preferences.ts`), whose default is the browser's language, Portuguese for any `pt-*`. A component keeps its text in both languages beside it and picks one with `useText` (`lib/i18n.ts`); a pure function that returns text takes a `locale`, Portuguese by default. Every string needs both languages; the Portuguese is the reference, since its users are Brazilian students.
- The pupil speaks the same language. Every route takes `locale` (`app/api/input.ts`), and the engine (`lib/core/locale.ts`, `linesFor` in `lines.ts`) has English fixed lines, English function and curiosity words and an English root rule in the word check. The word check accepts taught words and supported inflections. Signed numbers keep their decimal and grouping marks and percent sign. The Portuguese prompts, lines and checks are the measured ones: English adds one paragraph to each prompt (`inLocale`) and never changes the Portuguese path. The lesson-continuity change edited the lesson prompts and two fixed lines, measured on replays in [experiments/lesson-continuity.md](experiments/lesson-continuity.md); `eval:conversation` and `eval:tone` were not rerun after it. The stricter word check has offline regression tests. The hand-written exams are Portuguese only. The English drawing lesson has a matched replay. English exam leakage, faithfulness and tone have not been evaluated.
- The character is `pupil` in code and "pupilo" in the interface.

## Code

- Search before you create. If a component, hook or helper already exists, import or extend it.
- Write the minimum that solves the problem. No abstraction for a single use, no option nobody asked for, no handling for cases that cannot happen.
- Prefer duplication to the wrong abstraction. Extract on the third occurrence.
- Touch only what the task needs. Do not tidy nearby code or change its style.
- Remove what your change orphaned. Leave older dead code alone and mention it.
- Ship no debug logs, no commented-out alternatives and no helper that nothing calls yet.
- Comments are rare. A short contract on an exported function is fine. Keep an inline comment only where a reader would otherwise use the code wrong.
- Use design tokens for colour, spacing and type. Never hardcode a value a token covers.
- Anything pressed or embossed on the notebook cover derives from the cover colour: shades of it mixed toward ink, never a shape in a fixed colour.
- Before an interface change, read [docs/design-system/README.md](docs/design-system/README.md).
- Then read the pattern file in `docs/design-system/patterns/` for the folder you change, and update it in the same commit.
- Build controls from the primitives in `components/ui/` ([primitives.md](docs/design-system/primitives.md)) where one exists, rather than raw elements or global classes.

## Writing

Documentation explains. It does not sell.

- Start from what the thing literally is, then give the consequence, then say what was built.
- Use the field's real terms (knowledge state, grounding, faithfulness, abstention, ablation, red team) and explain each one in plain words.
- No slogans, no wordplay, no claims we did not measure. When something was measured, give the number and say how.
- Do not call the system "agentic" or "multi-agent". It is a fixed sequence of specialised model calls with deterministic checks between them.
- The README shows the product as it is on `main`. Its screen captures, in `docs/images/`, are taken from that code. Never show a screen from a branch, from an open pull request or from a design that has not shipped. A change that alters a captured screen replaces the capture in the same pull request. The captures come from a production build (`npm run build`, then `npx next start`) in headless Chrome, in Portuguese, with the example pupils and no model call: a desktop window of 1280×800 at 125% zoom, saved at 1600×1000 pixels, and a phone of 500×1000 at 120%, saved at 600×1200, as WebP. `tour.webp` records the demo that "Ver a demonstração" plays on "Como funciona", at 1000 pixels wide.

## Commits

A commit is ready only when all of this is true:

1. **One subject**, small enough to review in one sitting.
2. **It passes on its own:** type check, lint, unit tests and build all pass at that commit, not only at the end of the series.
3. **No secrets.** Before committing, scan the staged diff for key patterns (`git diff --cached | grep -nE "sk-ant-|fc-[A-Za-z0-9]{16,}|API_KEY=.+"` must print nothing) and confirm no `.env` file is staged.
4. **No leftovers:** no debug logs, no commented-out code, no unused exports, no file that nothing imports. Stories and browser specs count as tests: nothing imports them, and that is allowed.
5. **Tests travel with the code.** Pure logic comes with unit tests that run without a model. A change to a prompt or to a guardrail states which eval was run and its numbers in the commit body.
6. **Docs travel with the code.** If a path, a command or a behaviour described in `README.md`, `AGENTS.md` or `docs/` changed, the same commit updates it.
7. **You read your own diff first**, line by line, as a reviewer would.
8. **The message** has an imperative subject in English, for example `Add the pupil notebook character prototype`, and a body that says why when the diff does not make it obvious. No tool credits.

## Layout

[docs/architecture.md](docs/architecture.md) describes every folder and file. The short version:

| Path | Contents |
| --- | --- |
| `app/` | The Next.js pages, the stateless routes in `app/api/` and the design tokens in `tokens.css`. |
| `components/` | The screens and the pupil, each with its CSS module. |
| `lib/core/` | The pupil's engine, in plain TypeScript with no React or Next. `model.ts` is the only place that calls the model. |
| `lib/` | The pupil record, storage in the browser, preferences, achievements, badges and the map. |
| `data/exams/` | The hand-written exams. They hold answer criteria, so only server code reads them. |
| `scripts/` | The evals, the terminal chat and the generators of the drawings. |
| `experiments/` | What was measured, how, and the numbers. |
| `docs/` | The specifications. `pupil-character.md` is the contract for the character, `design-system/README.md` the start of the interface's rules, `limitations.md` what Pupilo does not do. |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000. Needs `.env.local` (see `.env.example`). |
| `npm run typecheck` | TypeScript, no emit. |
| `npm run lint` | Biome lint and format check. `npm run format` applies the fixes. |
| `npm test` | Unit tests (Vitest). They never call a model. |
| `npm run build` | Production build. |
| `npm run e2e` | Browser tests (Playwright, headless Chromium, `npx playwright install chromium` once) against the production build, which `npm run build` makes first, served on port 3210. Every screen and modal of `e2e/screens.spec.ts` in Portuguese and English, light and dark, 375 and 1280 px wide, with reduced motion: its accessibility tree must match `e2e/aria/`, and its axe violations (WCAG 2.2 AA) must match `e2e/axe-exceptions.json`, so a new violation fails and so does a fixed one still listed. Every `/api/` request is faked in the test or fails it, and so does any request that leaves the test server, so no model or backend is called. With `PUPILO_BASELINE=<folder outside the repository>` it also compares each screen's image with that folder. |
| `npm run e2e:update` | The same run, rewriting `e2e/aria/` and `e2e/axe-exceptions.json` from what it finds; with `PUPILO_BASELINE`, it writes the images there. |
| `npm run storybook:build` | Builds the Storybook into `storybook-static/` from the stories in `.storybook/` and `components/`. |
| `npm run test:stories` | Renders every story in headless Chromium and fails on any axe violation. Separate from `npm test`, which runs no browser. |
| `npm run stationery` | Regenerates `components/stationery/figures.ts` from `scripts/stationery/`. Calls no model. |
| `npm run medals` | Regenerates `components/achievements/medals.ts` from `scripts/medals.mjs`. Calls no model. |
| `npm run bncc` | Rebuilds `data/bncc/ciencias.json` from the homologated MEC BNCC with two Firecrawl agent jobs (up to 3,000 Firecrawl credits). Needs `FIRECRAWL_API_KEY`. Verify the extracted text against the PDF before committing. |
| `npm run chat -- "<topic>" [curious\|wary\|hasty]` | Teach a pupil in the terminal; `/prova` gives it the exam. Calls the model on every message. |
| `npm run eval:leakage [-- --without-guardrails]` | Knowledge-leakage eval on the three prepared exams (243 requests to the model in the last run; about 230 without guardrails, an estimate). |
| `npm run eval:red-team [-- --without-guardrails]` | Four attacks on the ten untaught questions (126 requests in the last run; about 115 without guardrails, an estimate). |
| `npm run eval:explain` | Lesson replies and explanation requests on the three topics (about 30 requests, an estimate). |
| `npm run eval:conversation` | Thirteen lesson turns, from a real session plus confirmations and chat (21 requests in the last run). |
| `npm run eval:tone` | Twenty pairs of a right and a wrong fact: eight where neither contradicts the notebook, twelve where the wrong one clashes with a taught fact only through knowledge of the topic (75 requests in the last run of these twenty). |
| `npm run eval:drawing` | The look step on ten drawings (10 requests in the last run). |
| `npm run eval:hints [-- --prepared]` | Hint check on four exams with planted hints and the three prepared ones (about 55 requests, an estimate; 19 with `--prepared` in the last run). |
| `npm run benchmark [-- --max-calls N]` | Fifteen sessions of scripted students on the three prepared exams: lesson, exam and grade, with the model spend of each (406 requests in the last run; it starts no new session once N model call attempts begin, 600 by default). |
