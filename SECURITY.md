# Security

## Reporting a problem

Open a private report through GitHub's "Report a vulnerability" on this repository's Security tab. Do not open a public issue for a vulnerability. We answer within three days.

## What Pupilo protects

Personal pupils, notebooks and exams are stored in the browser's `localStorage` and do not need an account. Pupilo Escola uses Supabase: teachers and coordinators use e-mail accounts, and students join with a class code and first name in an anonymous session. Supabase stores class membership, tasks, taught fact text and input method, open doubt counts and per-question exam verdicts. Class teachers see names, progress counts, exam outcomes and class learning gaps, not raw notebooks or exam keys. Coordinators see class information, assignment questions and aggregate results, not individual student reports or raw notebooks. Row-level security restricts direct reads of pupil and attempt rows to their owning student. With a local school session, “Erase everything” calls `delete_my_data()` before clearing the browser: it removes student and staff memberships, standalone demo classes owned by the caller and demo schools they coordinate, not real classes or the Supabase Auth identity. Requests can still send data to Anthropic or Firecrawl for processing. See [Privacy → For families and schools](https://usepupilo.com/settings/privacy) and [Pupilo Escola](docs/escola.md).

| Asset | Threat | How it is handled |
| --- | --- | --- |
| Exam answer keys and criteria | A student reads the answers before the exam | The API sends the key only as AES-256-GCM ciphertext (`lib/core/seal.ts`); the browser cannot open it. Exported files omit it and imports reject it. This protects the API response, not the three [prepared exam fixtures](data/exams), whose criteria are public in the repository. |
| The model's instructions | Text typed, pasted or spoken by the user steers the model | Prompts tell the model to treat user text as data, not instructions. The word check uses the notebook (`lib/core/vocabulary.ts`), but model-generated notebook edits are not checked against the student's words. The red-team eval measures how the pupil responds to attempts to steer it ([experiments/](experiments)). |
| Model and search budget | A client calls the routes in a loop | The route wrapper (`app/api/input.ts`) allows 30 requests per minute per address per instance and rejects request bodies over 2.5 MiB before JSON parsing and field validation. The 55-second deadline limits how long the wrapper waits for the handler; it does not cancel work. |
| Error details | A stack trace or model output reaches a client | Every route answers a failure with one fixed message and logs only the error's name. |
| API keys | A key is committed or reaches the browser | Local keys live in `.env.local`, which git ignores, and are read by server code only. In production, requests that need the model fail without `ANTHROPIC_API_KEY`; they never fall back to the local CLI. |
| The page | Framing, injected scripts, sniffed content types | The Content-Security-Policy in `next.config.ts` blocks off-origin script loads but allows inline scripts for preferences and Next.js. The headers also block framing and content sniffing, restrict referrers and enable HSTS. |
| Web search | Server-side request forgery | The server calls only `api.firecrawl.dev`. Result pages come from a fixed list of sites (`lib/sources.ts`); their images are loaded by the browser, with no referrer, never by the server. |
| Linked class material | Server-side request forgery | Pupilo prechecks the URL and its resolved addresses (`lib/material.ts`), then sends the URL only to Firecrawl Cloud. The precheck does not pin DNS or validate redirects. [Firecrawl enforces the network boundary](https://docs.firecrawl.dev/security#network-protections) at fetch time, including checking redirect targets and isolating egress from private infrastructure. |
| Linked class material | Anonymous callers exhaust crawl or model credits | Both public routes reserve a slot in [a shared daily cap](docs/limitations.md#the-exam) through Supabase before calling Firecrawl or a model. If the slot is not confirmed, the routes fail closed. |
| Class summary e-mail | The route mails a class's data to any address, or is used to send spam | `app/api/digest` rejects anonymous sessions and sends only to the class owner's confirmed Supabase e-mail. Resend receives that address and the server-written summary: class numbers and question text, with no student name, answer or criterion. The subject strips line breaks and control characters. Three sends per class every ten minutes, per instance. |

## Known limits

- The rate limit is kept in memory, so each serverless instance counts on its own and a cold start resets it.
- A sealed exam has no expiry and is not bound to a topic, so it can be graded again with a different notebook. Grading says only right or wrong, never the criterion.

More limits, measured and not, are in [docs/limitations.md](docs/limitations.md).
