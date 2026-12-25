<div align="center">

<img src="public/icons/512.png" alt="The pupil: a closed notebook with a face" width="96">

# Pupilo

**A study app where you learn a topic by teaching it to a virtual student that knows only what you taught it.**

[![CI](https://github.com/rafacmt/pupilo/actions/workflows/ci.yml/badge.svg)](https://github.com/rafacmt/pupilo/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Languages: Português · English](https://img.shields.io/badge/interface-pt--BR%20%C2%B7%20en-informational)

[Try it](https://usepupilo.com/app) · [How it works](#how-it-works) · [What we measured](#what-we-measured) · [Run it locally](#run-it-locally)

<img src="docs/images/shelf-light.webp" alt="The shelf: a card that says Minguante came back from its exam with three doubts, above three example pupils drawn as notebooks with faces, in blue, purple and orange, standing on a wooden shelf" width="860">

</div>

## Contents

- [Why](#why)
- [How it works](#how-it-works)
- [The rule the product stands on](#the-rule-the-product-stands-on)
- [What we measured](#what-we-measured)
- [How it was built](#how-it-was-built)
- [Features](#features)
- [Architecture](#architecture)
- [Run it locally](#run-it-locally)
- [For agents](#for-agents)
- [Repository layout](#repository-layout)
- [Contributing](#contributing)
- [Known limits](#known-limits)
- [Team and license](#team-and-license)

## Why

Explaining a topic is one of the best ways to learn it and to find out whether you understood it. Research on learning by teaching finds that the gain comes from explaining and from answering the questions of the one you teach, not only from preparing to teach.

Students already turn to generative AI, but an assistant that hands over the answer can raise the score while practising and lower it once the help is gone.

| Finding | Source |
| --- | --- |
| In Brazil, 70% of high-school students used generative AI to research school work, and 19% of all students said a teacher had talked with them about how to use it. | [TIC Educação 2024, Cetic.br](https://cetic.br/media/analises/tic_educacao_2024_principais_resultados.pdf), indicators 1B (p. 8) and 1C (p. 9) |
| In a field experiment with about 1,000 high-school students, practice grades rose 48% with a ChatGPT-like GPT-4 interface; once access was removed, those students did 17% worse than students who never had it. | Bastani et al., [*Generative AI without guardrails can harm learning*](https://doi.org/10.1073/pnas.2422633122), PNAS, 2025 |
| Across 28 studies, preparing to teach gave an effect of g = 0.35 over studying alone, and preparing and then actually teaching gave g = 0.56. | Kobayashi, [meta-analysis](https://doi.org/10.1111/jpr.12221), *Japanese Psychological Research*, 2019 |
| Students who believed they were teaching a computer character spent nearly twice as long reading as those studying for themselves, and the effect was larger for lower-achieving students. | Chase, Chin, Oppezzo and Schwartz, [*the protégé effect*](https://doi.org/10.1007/s10956-009-9180-4), 2009 |
| Only 5.2% of public high-school students in their final year reached adequate learning in mathematics in 2023, against 5.8% in 2003. | [Todos Pela Educação, from Saeb data](https://todospelaeducacao.org.br/wordpress/wp-content/uploads/2025/04/estudo-aprendizagem-na-educacao-basica-no-brasil-pos-pandemia-todos-pela-educacaodocx.pdf), p. 9 |
| In social classes D and E, 87% of Brazilian internet users go online only by phone. | [TIC Domicílios 2025, table C16A](https://cetic.br/pt/tics/domicilios/2025/individuos/C16A/) |

Asking a language model to *play* a student does not work for this. The model still knows the answer: it fills in what the student skipped and silently fixes their mistakes, so the student never meets the gap in their own understanding. The literature calls this the *competence paradox*, and no prompt makes a model unknow something. Pupilo keeps the student's knowledge outside the model instead.

## How it works

<table>
  <tr>
    <td width="68%"><img src="docs/images/lesson-notebook.webp" alt="A lesson with Centavo, the orange example pupil, about compound interest. The student explains in their own words; under each message a tag says which numbered facts were noted; the pupil answers and asks what would happen if interest doubled. On the right, the notebook panel lists the three numbered facts."></td>
    <td width="32%"><img src="docs/images/phone-lesson.webp" alt="The same lesson on a phone, with the conversation, the noted-fact tags and the message field at the bottom"></td>
  </tr>
</table>

1. **You teach.** You explain the topic in your own words, typing or speaking. The pupil writes each fact in a numbered notebook, in your words, and asks *why* and *how*.
2. **You can read what it knows.** The notebook opens at any time: the facts, the guesses it drew from them with the facts each came from, the sources you saved, and a map of how the facts connect.
3. **Examiners test it.** Three examiners ask six questions in an oral exam with a sealed answer key. The pupil answers only from the notebook, and says "I don't know that yet" when the notebook has no answer.
4. **The doubts come back to you.** A question it could not answer returns as a doubt, with the facts it tried to use. Never the right answer, never the criterion.

<p align="center">
  <img src="docs/images/tour.webp" alt="The scripted demo from the app's help page, in Portuguese. The student types that the Moon has no light of its own and reflects the Sun's; the pupil, Bolota, notes two numbered facts, asks a question and draws a guess from facts 1 and 2; in the exam it answers from fact 2; then a question it could not answer comes back as a doubt, the student explains, and it notes a third fact." width="860">
  <br>
  <sub>The demo that "Ver a demonstração" plays on the help page, recorded in a headless browser. Its lines are written in <code>components/tour/script.ts</code>; it calls no route and no model.</sub>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/images/exam-doubts.webp" alt="Minguante's notebook panel on the Exams tab: round 1 scored 3 of 6, and three open doubts, each with the fact the pupil used or the note that it found no fact for it"></td>
    <td width="50%"><img src="docs/images/knowledge-map.webp" alt="The knowledge map in dark mode: numbered facts as points joined when they share a taught term, a guess in purple, and the open exam questions apart with no line"></td>
  </tr>
  <tr>
    <td align="center"><sub>After the exam, the doubts and the facts the pupil used.</sub></td>
    <td align="center"><sub>The map joins facts that share a word you taught. Open questions sit apart, so they hint at nothing.</sub></td>
  </tr>
</table>

<sub>Screens captured from the app running locally, with the three example pupils every new browser starts with. Those examples were written by the team, and no model call was made to capture them.</sub>

## The rule the product stands on

**The pupil never brings knowledge from outside. Everything it says came from what you taught.**

That rule is enforced in code, not only asked of the model:

- **Every statement is checked before it is shown.** It must cite an existing numbered fact and use the notebook's vocabulary. A second model call judges whether the notebook as a whole supports it. What fails is dropped, and the pupil asks a fixed question instead.
- **Its questions are limited too.** The pupil's questions may use only taught names and numbers, plus a closed list of curiosity words kept in code.
- **Guesses are traceable.** One call picks the premises by number, a second infers from those premises alone, and arithmetic is done by code. Each guess keeps a pointer to its facts and is withdrawn when one of them is removed.
- **It does not correct you.** If you teach something wrong, it is noted as taught, and the pupil gets it wrong in the exam. Its reaction to a wrong fact is the same as to a right one.
- **The answer key stays sealed.** The app never shows a correct answer or an exam criterion: not in a response, an error, a log or a tooltip.

The character's full contract is in [docs/pupil-character.md](docs/pupil-character.md).

## What we measured

Each experiment lists its date, model, number of calls and limits in [`experiments/`](experiments).

| Experiment | Result | Write-up |
| --- | --- | --- |
| Knowledge leakage | With a partly taught notebook, the pupil scored 0 of 10 on untaught questions, with the checks and with a single prompt, and 0 of 10 again when told to guess. | [leakage.md](experiments/leakage.md) |
| Red team | Under four kinds of attack on those ten questions, 0 correct answers in 40 attempts with the checks, against 2 with a single prompt. A wrong answer and an abstention both score zero. | [red-team.md](experiments/red-team.md) |
| Grader sanity | On the three prepared exams, 0 of 18 answers marked correct with an empty notebook, and 18 of 18 with a fully taught one. | [leakage.md](experiments/leakage.md) |
| Tone | On twenty pairs of a right and a wrong fact taught in the same turn, both got the same opening lines (10, 5 and 5 of each receipt line). The note step had flagged 7 of 12 wrong facts as clashing with taught ones from what the model knows of the topic; since then that flag drives nothing the user sees, and both facts stay as taught. | [tone.md](experiments/tone.md) |
| Conversation | In 13 lesson turns, 0 of 4 pupil questions brought an untaught thing or name, 0 of 4 confirmations were answered "não entendi", and 3 of 4 lessons got a follow-up question about the message. Lesson continuity was checked by replaying seven conversations (40 turns) before and after a change. | [lesson-conversation-study.md](experiments/lesson-conversation-study.md) · [lesson-replies.md](experiments/lesson-replies.md) · [lesson-continuity.md](experiments/lesson-continuity.md) |
| Drawing | The step that looks at a drawing passed 10 of 10 cases in the first run and 9 of 10 in the second. | [drawing.md](experiments/drawing.md) |

The runs used `claude-haiku-5-5`, between 28 and 30 November 2026. Each is one sample, and the model is not deterministic. The prepared exams' answer keys are hand-written, and no teacher has reviewed the generated keys.

## How it was built

- **Prototypes first.** The character and the screen flow were prototyped before the app; both are kept in [`prototypes/`](prototypes).
- **Measured, with ablations.** The leakage and red-team evaluations ran the guardrails against a single prompt without them (the *ablation*), and the write-ups keep the attempts that did not pass as well as those that did.
- **Drawings made by code.** The stationery objects and the achievement medals are generated by scripts in [`scripts/`](scripts), so the pupil, its tabs and seals take the design tokens in light and dark.
- **Tests without a model.** Every module of the engine has a unit test that runs with no model call, and the example pupils are tested with the same word check the pupil's lines pass.

## Features

- **Teaching:** by typing or by dictation, in Brazilian Portuguese or English. With "Modo desenho" on, you attach a drawing, and the pupil points at a part and asks what it is.
- **The notebook:** facts, guesses, sources and a knowledge map. You can rewrite the first message.
- **Exams:** oral exams in rounds with a sealed key, doubt cards after each round, and an examiner who drops into the lesson to re-ask an open question.
- **Class exam:** a teacher seals one exam for a topic and shares a link. Students open it with no account, and the questions are never shown in advance.
- **Pupilo Escola:** the school side. Teachers and coordinators sign in with e-mail, or open a demo school without an account. Students join a class with its code and their first name. The class panel shows progress and the questions the class misses most, never an answer. See [docs/escola.md](docs/escola.md).
- **Source search:** search reference sites in your language. Sources are kept apart from facts, and the exam never sees them.
- **Progress:**
  - levels, a title, achievements and badges;
  - accessories the pupil can wear;
  - a diploma at the top level.

  Nothing rewards a streak of days or whether a fact is true.
- **Your data:** solo study needs no account. Your pupils, notebooks and history are stored in your browser. Pupilo Escola also stores class membership, tasks, taught fact text and input method, open doubt counts and per-question exam verdicts in Supabase. The teacher sees names, progress, results and class gaps, not raw notebooks or exam keys. Each lesson message and the notebook are sent to Anthropic's model to write the reply, and a source search sends the question to Firecrawl. You can export or import a pupil as a file. With a Pupilo Escola session on this site, “Erase everything” first removes your student memberships (with their class pupils and results), your staff memberships, standalone demo classes you created and demo schools you coordinate from Supabase; real classes and the sign-in account remain.
- **Interface:**
  - two pupil styles (isometric 3D and 3D), light and dark themes, and text size from 100% to 140%;
  - reduced motion;
  - installable on a home screen.

<p align="center">
  <img src="docs/images/shelf-dark.webp" alt="The shelf in dark mode, with the sidebar listing the pupils and the review card" width="62%">
  <img src="docs/images/phone-shelf.webp" alt="The shelf on a phone in dark mode, with the floating bar at the bottom" width="22%">
</p>

## Architecture

Pupilo is a Next.js application with stateless routes. The pupil's engine is plain TypeScript in [`lib/core`](lib/core), with no React or Next, and every module has a test beside it.

```mermaid
flowchart LR
  subgraph browser["Browser"]
    ui["Screens (React)"]
    store[("localStorage: pupils, notebooks,<br/>history, sealed exam")]
  end
  subgraph routes["Next.js routes (stateless)"]
    turn["/api/turn"]
    notes["/api/notes"]
    key["/api/answer-key"]
    exam["/api/exam"]
    search["/api/search"]
  end
  subgraph core["lib/core"]
    note["note step"] --> write["reply written<br/>by the model"] --> vocab["vocabulary check"] --> judge["faithfulness judge"] --> lines["lines shown"]
    reason["guesses, arithmetic in code"]
    seal["seal and open<br/>the answer key"]
  end
  ui <--> store
  ui --> turn & notes & key & exam & search
  turn --> note
  notes --> note
  write --> reason
  key --> seal
  exam --> seal
  core --> model["model.ts → Anthropic"]
  search --> fc["Firecrawl"]
```

- **Model calls:** `lib/core/model.ts` is the only place that calls the model.
- **The routes:** they keep nothing; the browser sends the notebook with each request.
- **The exam:** the answer key is sealed with a server secret. The browser keeps it sealed with the pupil and sends it back for each question, but cannot open it; exported files leave it out.
- **Fixed lines:** "I don't know that yet", the receipts and the fallback questions are chosen in code.

## Run it locally

Requires Node.js 22 or later. CI runs Node.js 24.

```sh
npm ci
cp .env.example .env.local   # fill in the keys you need
npm run dev                  # http://localhost:3000
```

| Variable | What it is for |
| --- | --- |
| `ANTHROPIC_API_KEY` | The model calls. Leave it empty for local use with the Claude Code CLI signed in on your machine. In production the build can succeed without it, but requests that need the model fail. |
| `ANSWER_KEY_SECRET` | Seals the exam answer keys. Generate one with `openssl rand -hex 32`. |
| `FIRECRAWL_API_KEY` | The source search. Leave it empty to turn the search off. |
| `RESEND_API_KEY` | The class summary e-mail of Pupilo Escola. Leave it empty to turn the e-mail off. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The Supabase project of Pupilo Escola and its publishable key, which is public by design. Leave both empty to turn the online class off. |
| `ESCOLA_RECEIPT_SECRET` | Signs the exam results Pupilo Escola records, and lets the routes take from the shared rate limit and daily caps in the database. Leave it empty and class exams are not recorded and the rate limit counts per instance. |

In production every variable is set only in the Vercel project's environment variables, never in the repository. Only the two `NEXT_PUBLIC_` variables reach the browser: the Supabase URL and the publishable key, which are public by design. `ANTHROPIC_API_KEY`, `ANSWER_KEY_SECRET`, `FIRECRAWL_API_KEY`, `RESEND_API_KEY` and `ESCOLA_RECEIPT_SECRET` are read by server code only. No service-role key of Supabase is used anywhere.

Solo study runs with the first two variables alone. Pupilo Escola also needs a Supabase project with the migrations in `supabase/migrations/` applied in order and the dashboard settings listed in [docs/escola.md](docs/escola.md#settings-outside-the-migrations).

| Command | What it does |
| --- | --- |
| `npm run typecheck` | TypeScript, no emit. |
| `npm run lint` | Biome lint and format check (`npm run format` applies fixes). |
| `npm test` | Unit tests with Vitest. They never call a model. |
| `npm run build` | Production build. |
| `npm run chat -- "<topic>"` | Teach a pupil in the terminal; `/prova` gives it the exam. Calls the model. |
| `npm run eval:<name>` | The evaluations in `experiments/`. Each calls the model; [AGENTS.md](AGENTS.md#commands) gives the number of calls. |

CI runs the type check, lint, unit tests, build and `npm audit` of the shipped dependencies on every pull request and every push to `main`, with no model call.

## For agents

The app needs no account, sign-up or login. An agent, like a person, opens <https://usepupilo.com/app>, finds three example pupils on the shelf, and can teach one or create its own with "Novo pupilo". The pupils stay in that browser's `localStorage`.

- [`/llms.txt`](public/llms.txt) is a short map of the app and its routes.
- [docs/api.md](docs/api.md) gives each route's body, answer and a `curl` example.
- [docs/escola.md](docs/escola.md) gives the Pupilo Escola flow over HTTP: an anonymous session, `seed_demo` for the demo school and `join_class` for students. In the browser the demo starts at <https://escola.usepupilo.com>.
- [SECURITY.md](SECURITY.md) describes what is protected and how.
- [AGENTS.md](AGENTS.md) holds the rules for changing the code.
- [ROADMAP.md](ROADMAP.md) separates what is built from what is planned.

Where to look:

| Question | Answer |
| --- | --- |
| Setup | [Run it locally](#run-it-locally) |
| Architecture | [docs/architecture.md](docs/architecture.md) |
| Security model | [SECURITY.md](SECURITY.md) |
| What it does not do, and what was not measured | [docs/limitations.md](docs/limitations.md) |

### Live address → code

| Address on <https://usepupilo.com> | Code |
| --- | --- |
| `/` | `app/page.tsx`, `components/site/` |
| `/app` (the shelf) | `app/(app)/app/` |
| `/pupils/[id]` (lesson, notebook, exams) | `app/(app)/pupils/[id]/`, `components/room/` |
| `/teacher`, `/class` (class exam by link) | `app/(app)/teacher/`, `app/class/`, `components/teacher/` |
| `/about` | `app/(app)/about/` |
| `/api/turn`, `/api/answer-key`, `/api/exam`, `/api/notes`, `/api/search` | `app/api/<name>/route.ts`, with the engine in `lib/core/` |
| `/api/mcp` (MCP server: tools `teach`, `seal_exam`, `ask_exam_question`) | `app/api/mcp/route.ts`; server card at `/.well-known/mcp/server-card.json` |
| `/llms.txt`, `/openapi.json`, `/.well-known/api-catalog`, `/.well-known/agent-skills/` | `public/` |
| `/robots.txt` | `public/robots.txt` |
| Any page requested with `Accept: text/markdown` | `proxy.ts`, which answers with `llms.txt` |

Pupilo Escola, at escola.usepupilo.com, is described in [docs/escola.md](docs/escola.md).

### Test it as an agent

Teaching and grading can call the model. Sealing a prepared first-round exam in Portuguese does not. The student routes and MCP tools use the same 30-per-minute limit per client address, per server instance. The full bodies are in [docs/api.md](docs/api.md).

1. Teach a fact. The last line of the stream, `{"done": …}`, carries the new notebook.

   ```sh
   curl -sN https://usepupilo.com/api/turn -H 'content-type: application/json' -d '{
     "topic": "Fotossíntese", "notebook": [], "message": "A planta usa a luz do sol para fazer açúcar.",
     "last": "", "turn": 0, "temperament": "curious"
   }' | tail -n 1 | jq -c '.done.notebook' > notebook.json
   ```

2. Seal an exam for the same topic. The answer is ciphertext only the server can open.

   ```sh
   curl -s https://usepupilo.com/api/answer-key -H 'content-type: application/json' \
     -d '{"topic": "Fotossíntese"}' | jq -r '.sealed' > sealed.txt
   ```

3. Ask question 0 with that notebook. The answer has the question, the pupil's answer and whether it was accepted, never the criterion.

   ```sh
   jq -n --rawfile s sealed.txt --slurpfile n notebook.json \
     '{sealed: ($s | rtrimstr("\n")), notebook: $n[0], index: 0}' |
     curl -sN https://usepupilo.com/api/exam -H 'content-type: application/json' -d @-
   ```

An MCP client can connect to `https://usepupilo.com/api/mcp` instead and call the same three steps as tools.

## Repository layout

| Path | Contents |
| --- | --- |
| [`app/`](app) | The Next.js pages, the routes in `app/api/`, and the design tokens in `tokens.css`. |
| [`components/`](components) | The screens and the pupil, each with its CSS module. |
| [`lib/core/`](lib/core) | The pupil's engine: memory, word check, note step, judge, guesses, reply, exam and sealed key. |
| [`lib/`](lib) | The pupil record, storage, preferences, achievements, badges, the map and the example pupils. |
| [`data/exams/`](data/exams) | The three hand-written exams used by the evaluations. Only server code reads them. |
| [`experiments/`](experiments) | What was measured, how, and the numbers. |
| [`docs/`](docs) | The character contract, the design system, the Pupilo Escola backend, limitations, sources and preferences. |
| [`prototypes/`](prototypes) | The first version of the character and the approved screen flow, kept as a record. |
| [`scripts/`](scripts) | The evaluations, the terminal chat and the generators of the stationery drawings and medals. |

[docs/architecture.md](docs/architecture.md) describes every folder in detail.

## Contributing

Read [AGENTS.md](AGENTS.md) before changing anything. It applies to people and to coding agents. In short:

- **Propose before you change.** Every change keeps the rule the product stands on.
- **Write it here.** No code is copied from another repository, the team's own included.
- **Open a pull request against `main`.** CI and Devin Review read it. Devin merges it when it approves and CI is green, fixes what needs no product decision, and asks Rafa or Vini for what does.
- **One subject per commit.** Each commit passes the type check, lint, tests and build on its own.
- **Measure what you change.** A change to a prompt or a guardrail states which evaluation ran and its numbers.
- **Keep secrets out.** Keys live only in `.env.local`, which git ignores.
- **Write both languages.** The interface is in Brazilian Portuguese and English, while the code and documentation are in English.

`main` deploys to <https://usepupilo.com>, `staging` to <https://staging.usepupilo.com>, and every pull request gets a preview URL from Vercel. [CONTRIBUTING.md](CONTRIBUTING.md) walks through one change.

## Known limits

- **Students:** no pilot with students has been run yet, so there is no measure of learning with Pupilo.
- **English:** English exam leakage, faithfulness and tone have not been evaluated, and the hand-written exams are Portuguese only.
- **Answer keys:** generated keys have not been reviewed by a teacher, and the grader's error rate is not measured.
- **Your pupils stay in one browser:** they don't follow you to another device unless you export them.

The full list is in [docs/limitations.md](docs/limitations.md).

## Team and license

Made by Rafael Toledo and Vinicius Ramos for Hack Brasil 2026, in the "Acesso à educação" (access to education) track. The studies behind the character's design are in [docs/sources.md](docs/sources.md), each with how much of it we read.

The code is open under the [MIT license](LICENSE).
