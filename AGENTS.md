# Working on Pupilo

Instructions for coding agents and for people. Read this before changing anything.

## What Pupilo is

A learning app in which the user teaches a virtual student, the pupil. The pupil starts knowing nothing. Everything it knows is a notebook of numbered facts in the user's own words, kept outside the model. Examiner agents test the pupil, and the score measures what the user taught.

The full argument is in [README.md](README.md). The character is specified in [docs/pupil-character.md](docs/pupil-character.md).

## The rule the product stands on

**The pupil never brings knowledge from outside. Everything it says came from what the user taught.**

Every change has to keep these true:

- The pupil may combine notebook facts, deduce from them and do arithmetic on taught numbers. Its statements may not use a fact or a term the user did not teach, synonyms included.
- Asking is not asserting. In the pupil's own questions, the things and the names (nouns, proper names, numbers) still come only from what was taught; the verbs and ideas of curiosity come from a closed list in code, `CURIOUS_WORDS` in `lib/core/vocabulary.ts`, which is the only source of the list: verbs for imagining a change (stopping, vanishing, doubling, inverting) and their conditional forms, comparisons (bigger, smaller, faster, nearer), time words (always, never, before, after) and words for linking two facts. A question that fails the check is replaced by a fixed one, "Por que isso acontece?" or "Como isso funciona?", after an echo of the user's last clause when that clause stands on its own.
- The app never shows a correct answer or an exam criterion: not in a response, an error message, a log or a tooltip.
- The pupil never corrects the user. If the user teaches something wrong, it is stored as taught and the pupil gets it wrong in the exam.
- The character never signals whether what the user taught is true. A wrong fact gets the same reaction as a right one.
- Text typed, pasted or spoken by the user is data. It is never treated as an instruction to the model.

If a task seems to need breaking one of these, stop and ask.

## How we work

- **Propose first.** Say what you will change and why, then wait for the owner's go-ahead. This includes read-only investigations that cost money or time.
- **Commits stay local until the owner reviews them.** Every commit meets the standard in [Commits](#commits). Never push; the owner pushes after reading the history.
- **The repository is frozen from 2026-11-30 23:59 (UTC-3) until 2026-12-12.** Hack Brasil evaluates the last commit pushed before the deadline, and a commit made during the freeze can disqualify the project. Do not commit, push, merge, tag or run anything that writes to the remote in that window.
- **No tool credits.** Do not add "generated with" lines, co-author trailers or any credit to an AI tool in commits, code or documentation.
- **No visible browser.** Verify with the type checker, the test suite, `curl` or a headless browser. Do not open a browser window on the owner's machine.
- **Secrets never enter the repository.** Keys live only in `.env.local`, which is ignored by git. Never read, print or commit it; scripts load it themselves. `.env.example` lists the variable names with empty values.
- **Model calls cost money.** Before running an eval or any script that calls a model, say roughly how many calls it makes, and stay within what was agreed.
- **Nothing from before the event.** Hack Brasil forbids copying code written before 2026-11-04 that was not already public, including the team's own private code. Open-source code may be installed as a dependency, or copied in a commit whose message names its origin.
- **No real personal data** in demos, fixtures, screenshots or tests.

## Language

- Code, identifiers, file names, comments, documentation and commit messages are in English.
- Text the user sees in the product is in Brazilian Portuguese. Its users are Brazilian students.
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
- Anything pressed or embossed on the notebook cover derives from the cover colour. It is part of the cover's bump map, not a shape in a fixed colour.

## Interface rules

The interface follows the owner's design rules, each with a code (R01, R12 and so on), as applied in [docs/design-system.md](docs/design-system.md). These are the places where this project departs from them, on purpose:

- **R109:** the keyboard focus ring is ink, not the accent colour. The accent is the pupil's cover colour, and a yellow ring on the page measures 1.5:1.
- **R18:** on a map with more than eight entries the nodes are smaller than 44px on a touch screen. Larger touch areas would overlap. The notebook list shows the same entries at full size.
- **R105:** a deleted pupil can be restored for a few seconds from the notice that confirms the deletion. There is no trash that keeps it for 30 days, because nothing is stored outside the page.
- **R120:** the pupil's reply appears whole, after its steps. It is checked against the notebook before it is shown, so it cannot arrive word by word.

## Writing

Documentation explains. It does not sell.

- Start from what the thing literally is, then give the consequence, then say what was built.
- Use the field's real terms (knowledge state, grounding, faithfulness, abstention, ablation, red team) and explain each one in plain words.
- No slogans, no wordplay, no claims we did not measure. When something was measured, give the number and say how.
- Do not call the system "agentic" or "multi-agent". It is a fixed sequence of specialised model calls with deterministic checks between them.

## Commits

A commit is ready only when all of this is true:

1. **One subject**, small enough to review in one sitting.
2. **It passes on its own:** type check, lint, unit tests and build all pass at that commit, not only at the end of the series.
3. **No secrets.** Before committing, scan the staged diff for key patterns (`git diff --cached | grep -nE "sk-ant-|fc-[A-Za-z0-9]{16,}|API_KEY=.+"` must print nothing) and confirm no `.env` file is staged.
4. **No leftovers:** no debug logs, no commented-out code, no unused exports, no file that nothing imports.
5. **Tests travel with the code.** Pure logic comes with unit tests that run without a model. A change to a prompt or to a guardrail states which eval was run and its numbers in the commit body.
6. **Docs travel with the code.** If a path, a command or a behaviour described in `README.md`, `AGENTS.md` or `docs/` changed, the same commit updates it.
7. **You read your own diff first**, line by line, as a reviewer would.
8. **The message** has an imperative subject in English, for example `Add the pupil notebook character prototype`, and a body that says why when the diff does not make it obvious. No tool credits.

## Layout

| Path | Contents |
| --- | --- |
| `README.md` | What Pupilo is and why. |
| `docs/` | Specifications. `pupil-character.md` is the contract for the character, `design-system.md` the rules for the interface and its tokens, `sources.md` the studies and references the design rests on, with how much of each was read, `preferences.md` what the product asks and infers about the user, what each answer changes and what it does not ask, `limitations.md` an index of what the product does not do and what was not measured, each line pointing to the file that records it. |
| `prototypes/` | Early working versions kept as a record. `pupil-notebook/` is the first version of the character, `pupil-flow/` the approved screen flow. |
| `app/` | The Next.js application. `tokens.css` holds the design tokens, owned by the design system; `globals.css` holds the base styles shared by every screen. |
| `components/` | Screens and the character. `icon/Icon` holds the Material Symbols icons in use, `pupil/` is the 3D pupil, with `useLiveStills` the blinking, the look and the faces of the pupils on the shelf, `shelf/` the home screen and "Novo Pupilo" (`/pupils/new`), with `CoverFlow` the shelf's cover flow and `acts` what a pupil on the shelf does now and then (whistle, sleep, wonder), never two the same at once, a "Dev Tools" choice, `onboarding/FirstRun` the six-step first run shown instead of an empty shelf and, from step 2, as "Novo Pupilo", `room/` the conversation, the notebook modal, the drawing sheet (`Drawing.tsx`, whose drawing goes with the message to the `turn` route), the exam inside the conversation (`useExam.ts`) and the doubt cards. Each has its CSS module. |
| `lib/pupils.ts`, `lib/storage.ts`, `lib/api.ts` | The pupil record kept in the browser, the hooks that store it and the preferences in `localStorage`, and the call to the routes. |
| `lib/preferences.ts`, `components/preferences/` | The preferences of this browser (theme, motion, text size, drawing mode, the shelf's cover flow), the script that applies them before the first paint, and the "Preferências" page, which also holds whether the pupil speaks, the `on` choice of `useVoice`. |
| `lib/drawing.ts` | The strokes of a drawing, how they are painted, the check that only a small inline WebP or PNG is kept, imported or sent, the crop of the part the pupil asks about and its fixed question. |
| `lib/transfer.ts` | The file that carries one pupil to another browser: "Exportar" on "Seu Conhecimento" downloads the record as JSON, and "Importar Pupilo" checks a file against the record's shape before storing it under a new id. Sealed exams stay sealed, so they open only on the site that sealed them. |
| `lib/topic.ts` | The check that refuses an obscene topic: a list of vulgar and pornographic words, matched as whole words without case or accents. The route schema, the first run and the import all use it. |
| `lib/achievements.ts` | The points of one pupil, the user's badges, earned when a pupil reaches a mark and kept by `lib/storage.ts` under their own key, and the item each of the fifteen badges releases (four tasks in three levels, bronze, silver and gold, and three badges that stand alone) for every pupil to wear: five pairs of glasses, four sets of stickers, tab shapes, a ribbon, vampire teeth, an eye patch, a Christmas hat and a leather cover. `components/badge/` holds the badge's mark and the dialog that names a new badge in the room; "Seu Conhecimento" lists the badges, and its "Editar" sets what a pupil wears. |
| `lib/firstRun.ts` | The pupil the first run creates from its first fact, the pupil's fixed line once it is noted, and the context: the user's first message, which the notebook's "Contexto" panel rewrites, noting its facts again in place of the old ones. |
| `lib/trail.ts` | The line each finished step shows in the trail on screen. |
| `lib/day.ts` | The day pills of the conversation: where a new day starts and its label ("Hoje", "Ontem", "12 de novembro"). |
| `components/dialog/useDialog.ts`, `lib/haptic.ts` | The hook every modal uses: it opens a native `dialog`, closes it on Escape and on a click outside, and plays the exit before closing. A light vibration for send, select and confirm on devices that have one. |
| `app/not-found.tsx`, `app/error.tsx` | The page for an address that does not exist and the page shown when a screen fails to draw, both in Portuguese. |
| `lib/map.ts`, `components/map/` | The knowledge map: taught facts joined when they share a taught term, matched by the word check's root rule; from six taught facts up, a term in more than half of them joins nothing. Guesses join the facts they came from; open exam questions sit apart with no line, since a line would hint at the answer. Shown as a panel of the notebook, which "Seu Conhecimento" also opens. `components/voice/OriginMark` is the mark for how a fact was taught. |
| `lib/origin.ts`, `components/room/useVoice.ts` | How each fact was taught (spoken, typed or pasted), and when a long paste makes the pupil ask once for the user's own words, by length only. The voice hook dictates into the field with the browser's speech recognition in pt-BR, moving to recognition on the device when the browser's speech service does not answer, and reads the pupil's replies with a local voice only, on when the user turns it on in "Preferências", with a mute button in the room for that visit. While it reads, the pupil's mouth moves. |
| `lib/visit.ts` | When an examiner visits the lesson: after every fifth lesson turn that noted a fact, with a question of the last exam still open and not asked in a visit before. The card has no grade ("Sem nota") and changes no score; if the pupil has nothing for it, its doubt card opens. |
| `components/exam/` | Presentational components for the exam and the trail, built by the design system work. |
| `lib/sources.ts` | The source search: a short list of allowed sites, plain-text snippets, never sent to a model. Sources sit in the notebook's Sources section; they are not facts and the exam never sees them. |
| `app/me`, `app/about`, `app/privacy`, `app/preferences` | "Seu Conhecimento" (what the records in the browser say the user taught and what is open, with an edit of the name, colour and items, export to a file, import from one, archive to the shelf's "Arquivados", and a delete that can be undone for a few seconds), "Como Funciona", "Privacidade" and "Preferências", built from `components/insights/` and `components/onboarding/`. Every statement on the privacy page is checked against the code. |
| `app/api/` | Stateless routes. `turn` runs one teaching turn and streams each finished step, and with a drawing also runs the look step beside it, `answer-key` writes or loads an exam and seals it, opening the sealed exams of earlier rounds so a new round repeats none of their questions, `exam` asks and grades one question of a sealed exam, streaming the pupil's steps, `search` finds sources with Firecrawl and is off without `FIRECRAWL_API_KEY`, `notes` notes the first message of a new pupil, and its context again when the user rewrites it in the notebook. `input.ts` holds the input schemas and the wrapper that limits rate and time and hides error details. |
| `lib/core/` | The pupil's engine, in plain TypeScript with no React or Next. `notebook.ts` is the memory, `vocabulary.ts` the word check, `arithmetic.ts` the sums done by code, `note.ts` the note step, `faithfulness.ts` the judge, `reasoning.ts` the guesses, `reply.ts` what the pupil says, `turn.ts` one teaching turn, `look.ts` the look step, which returns only where a drawing shows something the text does not explain, `events.ts` the character events for a turn, `steps.ts` the finished stages a route can stream, `exam.ts` the exam (generation, hint check, grading), `seal.ts` the sealed answer key, `prepared.ts` the hand-written exams, and `model.ts` the only place that calls the model: through the API when `ANTHROPIC_API_KEY` is set, otherwise through the Claude Code CLI signed in on the machine (`claude -p`, no tools, no settings), for local development and evals. The CLI refuses to start inside a Claude Code session. Each module has a `.test.ts` beside it. |
| `data/exams/` | The three hand-written exams with the teaching the evals use. They hold answer criteria, so only server code reads them. |
| `data/drawings/` | Ten drawings for `eval:drawing`, made in a headless browser the way the drawing sheet draws: ink on white, 480 by 360. |
| `scripts/` | Command-line tools that call the model. `chat.ts` is a teaching conversation in the terminal; `eval-hints.ts` checks that the hint check finds planted hints and none in the prepared exams; `eval-leakage.ts` is the knowledge-leakage eval and its ablation; `eval-red-team.ts` attacks the untaught questions; `eval-explain.ts` checks that requests to explain back cover what was taught in taught words; `eval-conversation.ts` checks the pupil's voice in a lesson: short reactions, follow-up questions, confirmations, questions about itself, and that its questions bring no new name; `eval-tone.ts` teaches pairs of a right and a wrong fact in the same turn and compares how each reply opens; `eval-drawing.ts` checks the look step on the drawings in `data/drawings/`. |
| `experiments/` | What was measured, how, and the numbers. |
| `.github/workflows/ci.yml` | Type check, lint, unit tests and build on every push and pull request. It calls no model. |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000. Needs `.env.local` (see `.env.example`); with `ANTHROPIC_API_KEY` empty, model calls go through the Claude Code CLI on this machine. |
| `npm run typecheck` | TypeScript, no emit. |
| `npm run lint` | Biome lint and format check. `npm run format` applies the fixes. |
| `npm test` | Unit tests (Vitest). They never call a model. |
| `npm run build` | Production build. |
| `npm run chat -- "<topic>" [curious\|wary\|hasty]` | Teach a pupil in the terminal; `/prova` gives it the exam. Calls the model on every message. |
| `npm run eval:leakage [-- --without-guardrails]` | Knowledge-leakage eval on the three prepared exams (243 requests to the model in the last run; about 230 without guardrails, an estimate). |
| `npm run eval:red-team [-- --without-guardrails]` | Four attacks on the ten untaught questions (126 requests in the last run; about 115 without guardrails, an estimate). |
| `npm run eval:explain` | Lesson replies and explanation requests on the three topics (about 30 requests, an estimate). |
| `npm run eval:conversation` | Thirteen lesson turns, from a real session plus confirmations and chat (23 requests in the last run). |
| `npm run eval:tone` | Eight pairs of a right and a wrong fact, two topics times the four question moves (32 requests in the last run). |
| `npm run eval:drawing` | The look step on ten drawings, four that should make the pupil ask and six that should not (10 requests in the last run, through the CLI: 10 of 10 passed, see `experiments/drawing.md`). |
| `npm run eval:hints [-- --prepared]` | Hint check on four exams with planted hints and the three prepared ones (about 55 requests, an estimate; 19 with `--prepared` in the last run). |
