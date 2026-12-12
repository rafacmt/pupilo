# Security

## Reporting a problem

Open a private report through GitHub's "Report a vulnerability" on this repository's Security tab. Do not open a public issue for a vulnerability. We answer within three days.

## What Pupilo protects

Pupilo has no accounts and no database. A pupil, its notebook and its exams live in the browser's `localStorage`. The routes in `app/api/` keep nothing between requests.

| Asset | Threat | How it is handled |
| --- | --- | --- |
| Exam answer keys and criteria | A student reads the answers before the exam | The key is sealed with AES-256-GCM (`lib/core/seal.ts`) under `ANSWER_KEY_SECRET`, which only the server holds. The browser stores the sealed string and cannot open it. Exported files leave it out, and an import refuses a file that has one. No response, error message or log carries a criterion. |
| The model's instructions | Text typed, pasted or spoken by the user steers the model | User text is data. Prompts wrap it and say it is never an instruction, and the pupil's statements pass a deterministic word check against what was taught (`lib/core/vocabulary.ts`). The red-team eval measures this ([experiments/](experiments)). |
| Model and search budget | A client calls the routes in a loop | Each route validates its body with a zod schema (`app/api/input.ts`), limits field sizes, allows 30 requests per minute per address and per server instance, and stops after 55 seconds. |
| Error details | A stack trace or model output reaches a client | Every route answers a failure with one fixed message and logs only the error's name. |
| API keys | A key is committed or reaches the browser | Keys live only in `.env.local`, which git ignores, and are read by server code only. A production build refuses to run the model without `ANTHROPIC_API_KEY`, instead of falling back to the local CLI. |
| The page | Framing, injected scripts, sniffed content types | `next.config.ts` sends a Content-Security-Policy that allows scripts only from this origin, `frame-ancestors 'none'`, `nosniff`, a strict referrer policy and HSTS. |
| Web search | Server-side request forgery | The server calls only `api.firecrawl.dev`. Result pages come from a fixed list of sites (`lib/sources.ts`); their images are loaded by the browser, with no referrer, never by the server. |

## Known limits

- The rate limit is kept in memory, so each serverless instance counts on its own and a cold start resets it.
- A sealed exam has no expiry and is not bound to a topic, so it can be graded again with a different notebook. Grading says only right or wrong, never the criterion.
- The Content-Security-Policy allows inline scripts, for the script that applies the stored preferences before the first paint.

More limits, measured and not, are in [docs/limitations.md](docs/limitations.md).
