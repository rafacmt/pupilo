# Security

## Reporting a problem

Open a private report through GitHub's "Report a vulnerability" on this repository's Security tab. Do not open a public issue for a vulnerability. We answer within three days.

## What Pupilo protects

The app has no accounts and no database of its own: pupils, notebooks and exams are stored in the browser's `localStorage`, not on Pupilo's server. Pupilo Escola, the class side, is the exception: it keeps classes on Supabase under anonymous sessions ([docs/escola.md](docs/escola.md)). Requests can still send data to Anthropic or Firecrawl for processing. See [Privacy → For families and schools](https://usepupilo.com/settings/privacy) for what leaves the browser.

| Asset | Threat | How it is handled |
| --- | --- | --- |
| Exam answer keys and criteria | A student reads the answers before the exam | The API sends the key only as AES-256-GCM ciphertext (`lib/core/seal.ts`); the browser cannot open it. Exported files omit it and imports reject it. This protects the API response, not the three [prepared exam fixtures](data/exams), whose criteria are public in the repository. |
| The model's instructions | Text typed, pasted or spoken by the user steers the model | Prompts tell the model to treat user text as data, not instructions. The word check uses the notebook (`lib/core/vocabulary.ts`), but model-generated notebook edits are not checked against the student's words. The red-team eval measures how the pupil responds to attempts to steer it ([experiments/](experiments)). |
| Model and search budget | A client calls the routes in a loop | The route wrapper (`app/api/input.ts`) allows 30 requests per minute per address per instance and parses the body before validating field sizes. The 55-second deadline limits how long the wrapper waits for the handler; it does not cancel work. |
| Error details | A stack trace or model output reaches a client | Every route answers a failure with one fixed message and logs only the error's name. |
| API keys | A key is committed or reaches the browser | Local keys live in `.env.local`, which git ignores, and are read by server code only. In production, requests that need the model fail without `ANTHROPIC_API_KEY`; they never fall back to the local CLI. |
| The page | Framing, injected scripts, sniffed content types | The Content-Security-Policy in `next.config.ts` blocks off-origin script loads but allows inline scripts for preferences and Next.js. The headers also block framing and content sniffing, restrict referrers and enable HSTS. |
| Class data (Pupilo Escola) | A student, or another teacher, reads or changes a class that is not theirs | Every table has row level security: a student reads only their own rows, their class and its assignments, and a teacher only the classes they own. A signed-out caller has no privilege on any table. No table holds a criterion or a right answer, and students cannot read the question list ([`supabase/migrations/`](supabase/migrations)). |
| Web search | Server-side request forgery | The server calls only `api.firecrawl.dev`. Result pages come from a fixed list of sites (`lib/sources.ts`); their images are loaded by the browser, with no referrer, never by the server. |

## Known limits

- The rate limit is kept in memory, so each serverless instance counts on its own and a cold start resets it.
- A sealed exam has no expiry and is not bound to a topic, so it can be graded again with a different notebook. Grading says only right or wrong, never the criterion.
- In Pupilo Escola the student's browser writes its own rows, so a student who calls the API directly can record exam results the exam did not give. An anonymous session cannot be recovered once the browser's storage is cleared.

More limits, measured and not, are in [docs/limitations.md](docs/limitations.md).
