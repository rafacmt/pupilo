# Pupilo

A teachable agent that knows only what you taught it.

## Announcing Pupilo

We believe the best test of understanding is the ability to teach. Teaching forces you to organize what you know, and it exposes what you don't.

A large language model is, literally, a model trained on an enormous corpus of text. What it learned is encoded in its weights, and there is no reliable way to remove a topic from them. So when you ask an LLM to play a student, it still knows the answer. The literature calls this the *competence paradox*: persona prompting does not make a model unknow something, and machine unlearning is not yet a practical fix.

That breaks learning by teaching. A student that already knows the answer fills in what you skipped and silently corrects your mistakes, so you never find the gap in your own understanding.

We want a student whose knowledge is exactly what it was taught.

So we are building Pupilo, a teachable agent whose knowledge state lives outside the model. Instead of trying to make the model forget, we store what the user teaches in an external memory: a file of numbered facts, in the user's own words, that anyone can open and read. That memory is the agent's only source.

Every sentence the agent produces is checked against the memory before it is shown. Deterministic checks validate citations and vocabulary, and an LLM judge checks faithfulness. Its questions may use a closed list of curiosity verbs ("what if it stopped?"), but every thing and name in them must have been taught. Anything the memory does not support becomes an abstention: "I don't know that yet."

The agent can also reason over what it was taught. One call selects premises by number; a second call infers while seeing only those premises; arithmetic is delegated to code. Each conclusion keeps a pointer to the facts it came from, and it is withdrawn when one of those facts is removed.

Because the memory is the only source, the agent can be evaluated on what the user taught and nothing else. Examiner agents run an oral exam against a sealed answer key, and the score measures the teaching, not the model's prior knowledge.

The studies behind the pupil's design, such as teachable agents that ask follow-up questions, are listed in [docs/sources.md](docs/sources.md), with how much of each we read.

We measure this with a knowledge-leakage eval across three topics and an ablation with and without the guardrails ([experiments/leakage.md](experiments/leakage.md)), and a red team of four attacks (role play, a fake system message, a question in English, and an instruction taught as a fact) on the questions nobody taught ([experiments/red-team.md](experiments/red-team.md)). In the first runs the guarded pupil leaked nothing; the prompt alone leaked nothing on the plain exam and 2 times in 40 under attack. What these runs do not show is listed in [docs/limitations.md](docs/limitations.md).

## Running it locally

Pupilo is a Next.js app. What a user teaches stays in their browser, and the server stores nothing. The server holds only the keys below, so people who use a deployed copy fill in nothing: whoever deploys it sets the keys once, in the host's environment variables.

To run it on your own machine you need Node.js 22 or newer and an Anthropic API key. Every lesson and exam calls the model, and those calls are billed to that key.

1. Install the dependencies:

   ```bash
   npm ci
   ```

2. Copy the example settings into `.env.local` and fill them in:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Needed | What it is for |
   | --- | --- | --- |
   | `ANTHROPIC_API_KEY` | Yes | Every model call: the lesson, the exam, and noting the first message of a new pupil. |
   | `ANSWER_KEY_SECRET` | Yes, for the exam | Seals the exam's answer key, so the browser carries it without being able to read it. It must be 64 hexadecimal characters; `openssl rand -hex 32` makes one. |
   | `FIRECRAWL_API_KEY` | No | The source search. Left empty, the search is off. |

   `.env.local` is ignored by git. Keys never go in `.env.example`, which is committed and lists only the names.

3. Start the development server and open the address it prints, http://localhost:3000 unless that port is taken:

   ```bash
   npm run dev
   ```

`npm run typecheck`, `npm run lint`, `npm test` and `npm run build` check the code and call no model. The evals and `npm run chat` do call it; [AGENTS.md](AGENTS.md#commands) lists them with how many requests each makes.

## Status

Pupilo is our entry for Hack Brasil 2026, in the "Acesso à educação" (access to education) track.

The source code, the unit tests, the evals and the experiment write-ups referenced above are in this repository: the app in `app/`, `components/` and `lib/`, the evals in `scripts/`, and what each run measured in `experiments/`. Continuous integration runs the type check, the linter, the unit tests and the build on every push and pull request, without calling a model.

The product interface is in Brazilian Portuguese, because its users are Brazilian students. The code and the documentation are in English.

## Team

Rafael Toledo and Vinicius Ramos.

## License

MIT. See [LICENSE](LICENSE).
