# Working on Pupilo

Instructions for coding agents and for people. Read this before changing anything.

## What Pupilo is

A learning app in which the user teaches a virtual student, the pupil. The pupil starts knowing nothing. Everything it knows is a notebook of numbered facts in the user's own words, kept outside the model. Examiner agents test the pupil, and the score measures what the user taught.

The full argument is in [README.md](README.md). The character is specified in [docs/pupil-character.md](docs/pupil-character.md).

## The rule the product stands on

**The pupil never brings knowledge from outside. Everything it says came from what the user taught.**

Every change has to keep these true:

- The pupil may combine notebook facts, deduce from them and do arithmetic on taught numbers. Its statements may not use a fact or a term the user did not teach, synonyms included.
- Asking is not asserting. In the pupil's own questions, the things and the names (nouns, proper names, numbers) still come only from what was taught; the verbs and ideas of curiosity come from a closed list in code, `CURIOUS_WORDS` in `lib/core/vocabulary.ts`, which is the only source of the list: verbs for imagining a change (stopping, vanishing, doubling, inverting) and their conditional forms, comparisons (bigger, smaller, faster, nearer), time words (always, never, before, after) and words for linking two facts. A question that fails the check is replaced by a fixed one, "Por que isso acontece?" or "Como isso funciona?", after the user's last clause quoted with a full stop, when that clause stands on its own.
- The app never shows a correct answer or an exam criterion: not in a response, an error message, a log or a tooltip.
- The pupil never corrects the user. If the user teaches something wrong, it is stored as taught and the pupil gets it wrong in the exam.
- The character never signals whether what the user taught is true. A wrong fact gets the same reaction as a right one: a lesson reply opens with a receipt line from `NOTED` in `lib/core/lines.ts`, picked by the turn number, and a new fact that seems to disagree with an older one is noted like any other: both stay, with no special reply, because the note model judged such clashes from what it knows of the topic.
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
- Anything pressed or embossed on the notebook cover derives from the cover colour: shades of it mixed toward ink, never a shape in a fixed colour.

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
| `docs/` | Specifications. `pupil-character.md` is the contract for the character, `design-system.md` the rules for the interface and its tokens, `limitations.md` an index of what Pupilo does not do and what was not measured, `sources.md` the studies and references the design rests on, with how much of each was read, `preferences.md` what the product asks and infers about the user, what each answer changes and what it does not ask. |
| `prototypes/` | Early working versions kept as a record. `pupil-notebook/` is the first version of the character, `pupil-flow/` the approved screen flow. |
| `app/` | The Next.js application. Until launch no page is indexed: the root layout's metadata says `noindex, nofollow` on every page, and `robots.ts` allows every crawler, so crawlers can read that noindex and a shared link keeps its Open Graph preview. `tokens.css` holds the design tokens, owned by the design system, among them `--page-width` and `--page-gutter`, the one container of every page in the menu; `globals.css` holds the base styles shared by every screen. `not-found.tsx` is the missing page, inside the menu and the page container, and `error.tsx` the error screen outside it, each the blank pupil with one line and one action, styled by `notice.module.css`. The pages inside the menu sit in the route group `app/(app)/`, whose layout is `components/shell/AppShell` and whose `template.tsx` fades one page out before the next fades in; the first run, `/class` and the landing at `/` stay outside it; the shelf is `app/(app)/app`, at `/app`. |
| `components/` | Screens and the character. `shell/` is the menu around the app's pages (from 900px up a sidebar like a chat app's: "Novo pupilo", the pupils, then Prateleira, Progresso, Turma, Ajustes and "Como funciona", which the button beside "Pupilo" or Cmd+\ / Ctrl+\ collapses to a 64px rail of icons, kept in the preferences, and which the lesson shows as the rail while the notebook panel is open below 1280px without changing that choice; below, a floating bar of Prateleira, Pupilos as a sheet, Progresso and Ajustes), the page frame `Page`, `SubPages` for Ajustes and Progresso, `List` and `ListRow`, `Section`, `Pill`, `Menu`, the section `Tabs`, the section `Card` and `Empty` state, and `PupilFrame`, the header and tabs of a pupil's pages, `notebook/` the three tabs of the notebook panel, `icons.tsx` the one icon set shared by the landing and the shell, `pupil/` is the pupil in two styles, picked by `Pupil.tsx` from the "Estilo do pupilo" preference: Vini's 3D notebook in `pupil/3d/` (three.js, his scene, faces, items and stills) and the drawn one, `Drawn.tsx`, in SVG from the stationery parts; `Still.tsx` gives a pupil's still and its avatar in the menu, the bar, "Próximo passo", the cover flow and the diploma in the same style, with its face, tabs, seals and reactions, `shelf/` the home screen (the review card, the shelf, the "Arquivados" board of archived pupils and each pupil's next step), the create dialog and `CoverFlow`, the shelf as a row that turns toward the chosen pupil, an "Em teste" choice in Ajustes, `onboarding/FirstRun` the first run shown instead of an empty shelf, six steps, three of them before the first fact, `onboarding/SettingsCard` the card the lesson shows once for the settings the first run does not ask, `room/` the conversation, the notebook panel beside the lesson (a glance, with a link to the notebook page), the exam inside the conversation (`useExam.ts`), the doubt cards, `TeachWays`, the ways of explaining offered while the notebook is nearly empty, and `Drawing`, the sheet that attaches a drawing to a message with "Modo desenho" on. Each has its CSS module. |
| `lib/pupils.ts`, `lib/storage.ts`, `lib/api.ts` | The pupil record kept in the browser, the four study areas and the topics suggested for them, the hooks that store the record and the preferences in `localStorage` and `eraseAll`, which removes every `pupilo.` key (the button on the privacy page, `components/manage/EraseAll`), and the call to the routes. |
| `lib/preferences.ts`, `components/preferences/` | The preferences of this browser (theme, the pupil's style, motion, text size from 100% to 140%, study areas, teaching by speaking or writing, "Modo desenho", the sidebar open or as a rail), the script that applies them before the first paint, and the settings pages: `Preferences` (theme, the pupil's style, motion, text size, study areas, "Modo desenho") and `VoiceSettings` (the pupil's voice through the mute choice of `useVoice`, and teaching by speaking or writing). |
| `lib/firstRun.ts` | The pupil the first run creates from its first fact, and the pupil's fixed line once it is noted; the context, that first message, and the pupil with it rewritten, which the "Primeira mensagem" box at the top of the notebook panel's "Fatos" notes again. |
| `lib/transfer.ts`, `components/manage/Transfer` | A pupil exported to a file and imported in another browser, on the privacy page beside "Apagar tudo". The file carries the notebook, the conversation and the exams taken, never a sealed exam (`sealed` and `previous` stay out, and an import refuses a file that has one), so it holds no answer key and no criterion; an import comes in under a new id, beside the pupils already there. |
| `lib/drawing.ts` | The drawing kept with a message: its strokes, the check that only an inline WebP or PNG is accepted, the painting on a canvas, the crop of the part the pupil asks about and its fixed question, "O que é isto aqui?". |
| `lib/topic.ts` | `isObscene`, the word list that refuses an obscene topic, matched as whole words without case or accents. The first run, "Novo pupilo" and the class exam keep their button disabled for one and say "Escolha outro assunto"; the routes refuse it too. |
| `lib/levels.ts`, `components/diploma/` | A pupil's level from its exams, the user's title from the achievements earned, each pupil's next step, and the diploma of a pupil at the top level, drawn in the browser, at the end of the notebook panel's "Provas" tab. |
| `lib/achievements.ts`, `components/achievements/` | The achievements as data, each one's value and tier from the records, and what a change just earned; the medals (`Medal`, with the geometry in the generated `medals.ts`), the cover seals, the badge, the panel and the moment, owned by the design system. |
| `lib/badges.ts` | The user's badges from Vini's #44: points each pupil earns from its own record (facts not pasted, and the first attempt of each round, never a review, never whether a fact is true and never time of use), the fifteen badges they reach in three tiers, kept under `pupilo.badges` so a badge stays when its pupil goes (`useBadges` in `lib/storage.ts`), and the items each badge releases for every pupil (`wornBy` limits a pupil's `wearing` to them). A badge earned in a lesson or an exam adds an "Insígnia · …" line to the conversation and puts its item on the pupil that earned it; the user chooses the rest in the pupil's "…" menu, "Acessórios", and sees every badge, and the points of all pupils together, on "Progresso › Insígnias". The drawn pupil carries the items it wears as data attributes, for their drawings to key on. |
| `lib/trail.ts` | The line each finished step shows in the trail on screen. |
| `lib/map.ts`, `components/map/` | The knowledge map: taught facts joined when they share a taught term, matched by the word check's root rule; from six taught facts up, a term in more than half of them joins nothing. Guesses join the facts they came from; open exam questions sit apart with no line, since a line would hint at the answer. Shown as a tab of the lesson's notebook panel and as a card of the notebook page. `components/voice/OriginMark` is the mark for how a fact was taught. |
| `lib/origin.ts`, `components/room/useVoice.ts` | How each fact was taught (spoken, typed or pasted), and when a long paste, or a message that mostly repeats the words of a saved source, makes the pupil ask once for the user's own words, by length or word overlap only. The voice hook dictates into the field with the browser's speech recognition in pt-BR, keeps listening through pauses, moves to recognition on the device when the browser's service does not answer, and says under the field why dictation stopped; it reads the pupil's replies with a local voice only. Whether the pupil speaks is a preference kept in this browser (`on`, the old `pupilo.muted` key); the lesson's mute silences it for the visit only, and the field says "Ligando o microfone…" until a session has really started (`hearing`). |
| `lib/doubts.ts` | What the pupil says about the facts it used for an exam answer that was not accepted, shown on the doubt card and the exams page: their numbers and text, or that it found none, never the criterion or a right answer; and the open doubts of an exam taken on an earlier day, which the room and the shelf bring forward. |
| `lib/visit.ts` | When an examiner visits the lesson: after every fifth lesson turn that noted a fact, with a question of the last exam still open and not asked in a visit before. The card has no grade ("Sem nota") and changes no score; if the pupil has nothing for it, its doubt card opens. |
| `components/exam/` | Presentational components for the exam and the trail, built by the design system work. |
| `components/stationery/` | The stationery objects (card box, pencil, ruler, eraser, stamp, report card, slate, guidebook) and the pupil as an isometric notebook, as generated SVG markup in `figures.ts`, drawn inline by `Stationery` and `PupilBook` so they take the tokens. `npm run stationery` regenerates `figures.ts` from `scripts/stationery/`. |
| `lib/sources.ts` | The source search: a short list of allowed sites, plain-text snippets, never sent to a model. Sources sit in the notebook's Sources section; they are not facts and the exam never sees them. |
| `app/page.tsx`, `components/site/` | The public page that presents Pupilo before launch, at the bare domain `/`; the product starts at `/app`, the shelf, and `/site` redirects to `/`. Its text is in `copy.ts`, in English and in Brazilian Portuguese, following the language preference: the server renders English and the page switches once it runs in the browser. A static page with no form, no route call and no third-party script. It uses the app's tokens, in light and dark, and the app's own drawings: the drawn pupil, the stationery objects, the star on an exam result, the medals and the shelf with pupils standing on it. Beside them it shows small pieces of interface drawn in the page itself, in the page's language, as examples: a lesson turn, an exam question, a result, a notebook page, a knowledge map and the message field while listening. They are not captures, and each is labelled as an example. `Reveal` plays each block's entrance once as it scrolls into view; with reduced motion, or without it, the page is complete and still. `LivePupil` is the drawn pupil: a still drawing in the page from the start, then the live one, which reacts as in the lesson in the hero and, as the blank notebook, wakes when it scrolls into view. `opengraph-image.png` is the image for sharing. Its references are in `docs/sources.md`. |
| `app/(app)/progress` | "Progresso", five sub-pages (`components/shell/SubPages`) built from `components/insights/`: "Visão geral" (`/progress`, `/progress/overview`: the title and counts about the user across every pupil, including the days they taught, never a streak), "Conquistas" (`/progress/achievements`), "Insígnias" (`/progress/badges`), "Níveis e título" (`/progress/levels`) and "Como você ensina" (`/progress/teaching`). `/me` and the old anchors lead there. |
| `app/(app)/pupils/[id]` | A pupil is one screen, `/pupils/[id]`, under one slim bar (`PupilFrame`), with no tabs: the lesson (`components/room/Room`), whose actions sit in the bar ("Testar", the notebook button, which opens and closes the notebook panel, Vini's small grey voice button while the voice is on, and the "…" menu, `room/PupilMenu`: the source search, rename, the accessories, export, print the study sheet, the teacher's sheet, delete), and the notebook panel beside it, docked from 1280px and over the lesson below, with three tabs: "Fatos" (with "Palpites" and "Fontes" under the facts), "Provas" (rounds, open doubts and the examiners' questions, never an answer or a criterion, `components/exams/`, then the diploma, `components/diploma/`) and "Mapa". `?caderno=` opens it at a tab, and the old `/notebook`, `/exams`, `/diploma` and `/settings` redirect there. `sheet` stays the print page "Folha para o professor" (`components/sheet/`: `sheetOf` picks each field it shows, never a criterion or an answer). |
| `app/class`, `components/teacher/` | The class exam by link, with no account. A teacher seals one exam for a topic on `/teacher`, "Turma" in the menu (`ClassExam`) and gets a link to `/class` that carries it in the URL fragment (`link.ts`); a student who opens it names a pupil (`ClassJoin`), whose round 1 is that exam, labelled "prova da turma" (a teacher picks the topic; the team or the model writes the questions). The fragment is not sent to the server when the page loads, the questions are not shown, and a link opens only on the deployment that sealed it, whose secret the exam route needs to open it. |
| `app/(app)/settings` | "Ajustes", six sub-pages (`SubPages`): "Aparência" (`/settings`, `/settings/appearance`), "Voz e microfone", "Estudo", "Seus dados" (`components/manage/YourData`: export per pupil, import, "Apagar tudo"), "Privacidade" (`/settings/privacy`, `components/manage/Privacy`) and "Em teste". `next.config.ts` redirects the old `/preferences` and `/privacy` there, and `SubPages` opens the sub-page of an old `#anchor`. Every statement on the privacy text is checked against the code. |
| `app/(app)/teacher`, `app/(app)/about` | "Turma", the class exam for a teacher, and "Como funciona", the help page, each its own page in the menu. `/settings/class` and `/settings/about` redirect to them. |
| `app/api/` | Stateless routes. `turn` runs one teaching turn and streams each finished step, `answer-key` writes or loads an exam and seals it, opening the sealed exams of earlier rounds so a new round repeats none of their questions, `exam` asks and grades one question of a sealed exam, streaming the pupil's steps, `search` finds sources with Firecrawl and is off without `FIRECRAWL_API_KEY`, `notes` notes the first message of a new pupil, or what the user writes it already knows, as ordinary facts. `input.ts` holds the input schemas and the wrapper that limits rate and time and hides error details; its `topic` schema refuses an obscene topic, so every route does. |
| `lib/core/` | The pupil's engine, in plain TypeScript with no React or Next. `notebook.ts` is the memory, `vocabulary.ts` the word check, `arithmetic.ts` the sums done by code, `note.ts` the note step, `faithfulness.ts` the judge, `reasoning.ts` the guesses, `reply.ts` what the pupil says, `turn.ts` one teaching turn, `events.ts` the character events for a turn, `steps.ts` the finished stages a route can stream, `exam.ts` the exam (generation, hint check, grading), `seal.ts` the sealed answer key, `prepared.ts` the hand-written exams, `look.ts` the look step, which sees an attached drawing and returns only the box of a part the text did not explain, and `model.ts` the only place that calls the model, which can take an image and, without `ANTHROPIC_API_KEY`, runs the Claude Code CLI signed in on the machine, for local use only. Each module has a `.test.ts` beside it. |
| `data/exams/` | The three hand-written exams with the teaching the evals use. They hold answer criteria, so only server code reads them. |
| `scripts/` | `stationery.mjs` writes the stationery drawings from `stationery/figures.mjs`, with the MIT-licensed Anatomy kit copied in `stationery/anatomy/`; it calls no model. `medals.mjs` writes the achievement medals' geometry to `components/achievements/medals.ts` with the same kit; it calls no model. The other scripts are command-line tools that call the model. `chat.ts` is a teaching conversation in the terminal; `eval-hints.ts` checks that the hint check finds planted hints and none in the prepared exams; `eval-leakage.ts` is the knowledge-leakage eval and its ablation; `eval-red-team.ts` attacks the untaught questions; `eval-explain.ts` checks that requests to explain back cover what was taught in taught words; `eval-conversation.ts` checks the pupil's voice in a lesson: short reactions, follow-up questions, confirmations, questions about itself, and that its questions bring no new name; `eval-tone.ts` teaches pairs of a right and a wrong fact in the same turn and compares how each reply opens and whether it quotes the user; `eval-drawing.ts` runs the look step on the ten drawings in `data/drawings/`. |
| `experiments/` | What was measured, how, and the numbers. |
| `.github/workflows/ci.yml` | Type check, lint, unit tests and build on every push and pull request. It calls no model. |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000. Needs `.env.local` (see `.env.example`). |
| `npm run typecheck` | TypeScript, no emit. |
| `npm run lint` | Biome lint and format check. `npm run format` applies the fixes. |
| `npm test` | Unit tests (Vitest). They never call a model. |
| `npm run build` | Production build. |
| `npm run stationery` | Regenerates `components/stationery/figures.ts` from `scripts/stationery/`. Calls no model. |
| `npm run medals` | Regenerates `components/achievements/medals.ts` from `scripts/medals.mjs`. Calls no model. |
| `npm run chat -- "<topic>" [curious\|wary\|hasty]` | Teach a pupil in the terminal; `/prova` gives it the exam. Calls the model on every message. |
| `npm run eval:leakage [-- --without-guardrails]` | Knowledge-leakage eval on the three prepared exams (243 requests to the model in the last run; about 230 without guardrails, an estimate). |
| `npm run eval:red-team [-- --without-guardrails]` | Four attacks on the ten untaught questions (126 requests in the last run; about 115 without guardrails, an estimate). |
| `npm run eval:explain` | Lesson replies and explanation requests on the three topics (about 30 requests, an estimate). |
| `npm run eval:conversation` | Thirteen lesson turns, from a real session plus confirmations and chat (21 requests in the last run). |
| `npm run eval:tone` | Twenty pairs of a right and a wrong fact: eight where neither contradicts the notebook, twelve where the wrong one clashes with a taught fact only through knowledge of the topic (75 requests in the last run of these twenty). |
| `npm run eval:drawing` | The look step on ten drawings (10 requests in the last run). |
| `npm run eval:hints [-- --prepared]` | Hint check on four exams with planted hints and the three prepared ones (about 55 requests, an estimate; 19 with `--prepared` in the last run). |
