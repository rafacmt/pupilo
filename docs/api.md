# Routes

The routes in `app/api/` take a JSON body by POST and keep nothing between requests: the browser sends the pupil's notebook with each call. No route needs an account or a key from the caller.

Every route shares the wrapper in `app/api/input.ts`:

- The body is limited to 2.5 MiB before JSON parsing, even without a `Content-Length` header. A larger body gets `413 {"error": "Pedido inválido."}`. Invalid JSON or schema validation gets `400` with the same message.
- Each address may make 30 requests a minute per server instance. Over that: `429`.
- After parsing and validating the body, the wrapper waits up to 55 seconds for the handler. It does not cancel work at the deadline. A handler failure or deadline returns `{"error": "Não deu certo agora. Tente de novo."}` and logs the error's name, not its details.
- `locale` is `"pt"` (default) or `"en"`, the language the pupil speaks.

Streamed routes answer `application/x-ndjson`: one `{"step": …}` line per finished stage, then `{"done": result}` or `{"error": message}`.

A `notebook` is an array of up to 40 facts, `{"n": 1, "text": "…", "from": [2, 3]}`; `from` is set only on a guess the pupil derived from other facts. Lines of text may not contain line breaks.

## `POST /api/turn` (streamed)

One teaching turn: the pupil notes what the teacher said and replies.

| Field | Type | |
| --- | --- | --- |
| `topic` | string, 1–80 | The pupil's topic. |
| `notebook` | notebook | What it knows now. |
| `message` | string, 1–500 | What the teacher said. |
| `last` | string, ≤2000 | The pupil's previous reply, or `""`. |
| `turn` | integer ≥0 | The turn number. |
| `temperament` | `curious`, `wary` or `hasty` | How the pupil asks. |
| `pending`, `doubts`, `doubt`, `drawing`, `drawingReply` | optional | A guess awaiting confirmation, open exam doubts, and an attached drawing (inline PNG or WebP). |

`done`: `{ notebook, added, move, lines: [{ text, fact }], events, look }`.

```sh
curl -sN https://usepupilo.com/api/turn -H 'content-type: application/json' -d '{
  "topic": "Fotossíntese", "notebook": [], "message": "A planta usa a luz do sol para fazer açúcar.",
  "last": "", "turn": 0, "temperament": "curious"
}'
```

## `POST /api/answer-key`

Writes an exam of six questions for a topic and seals it.

| Field | Type | |
| --- | --- | --- |
| `topic` | string, 1–80 | |
| `round` | integer 1–100, default 1 | Round 1 in Portuguese uses the hand-written exam when the topic has one. |
| `previous` | sealed strings, ≤20 | Earlier rounds; their questions are not repeated. |

Answer: `{ "sealed": "…" }`. The string is AES-256-GCM ciphertext; only the server can open it.

## `POST /api/exam` (streamed)

Asks the pupil one question of a sealed exam and grades it.

| Field | Type | |
| --- | --- | --- |
| `sealed` | string | From `/api/answer-key`. |
| `notebook` | notebook | |
| `index` | integer 0–5 | Which question. |

`done`: `{ examiner, question, answer, right, marked, alternatives }`. It never carries the criterion or a right answer.

## `POST /api/notes`

Notes a first message, or what the teacher writes the pupil already knows, as facts.

Body: `{ topic, text }` with `text` of 1–1000 characters. Answer: `{ "notebook": [...] }`.

## `POST /api/search`

Finds sources for a question with Firecrawl, on a fixed list of sites in the user's language. Answers `404` when the server has no `FIRECRAWL_API_KEY`.

Body: `{ query, topic?, locale }` with `query` of 2–120 characters. Answer: `{ "sources": [{ title, url, snippet, image? }] }`. Sources are not facts: the pupil and the exam never see them.

## `POST /api/material`

Reads a teacher's link, a web page or a PDF, with Firecrawl's scrape and suggests the topic of an exam on it. Answers `404` when the server has no `FIRECRAWL_API_KEY`.

Both linked-material routes are public. Once the link and its resolved addresses pass validation, each must reserve a slot in its own [shared daily cap](limitations.md#the-exam) before calling Firecrawl or a model. A spend refusal, a spend check timeout, or missing Supabase configuration gets a generic `429`.

Body: `{ url, locale }` with `url` of up to 2000 characters. Answer: `{ title, words, pdf, topic }`, never the material's text.

The link must be `http` or `https`, on the default port, with no user name or password, and its host a public address or a name whose every address is public; anything else is refused before Firecrawl is called. Firecrawl reads the main content as markdown (`onlyMainContent`), converts up to the first 12 pages of a PDF (`parsers: [{ "type": "pdf", "maxPages": 12 }]`), may serve a copy up to two days old from its cache (`maxAge`), and checks the page for hidden instructions (`checkPromptInjection`). A link that cannot be used answers `{ "problem": … }`, one of `url` (refused), `unreachable` (no page, or an error status), `short` (fewer than 80 words), `large` (Firecrawl response exceeds 256 KiB), `refused` (hidden instructions found or a scrape warning), `slow` (Firecrawl timed out) or `busy` (Firecrawl rate limit, credits or server error).

Pupilo stops reading the response as soon as it exceeds 256 KiB and sends at most 24,000 characters of cleaned markdown to the model.

## `POST /api/assignment`

Writes and seals an exam of six questions whose questions and criteria come from a teacher's link, for a class assignment. Answers `404` without `FIRECRAWL_API_KEY`.

Body: `{ url, topic, locale }`. The link is read again, from Firecrawl's cache when `/api/material` just read it, so the material never passes through the browser. Answer: `{ topic, sealed, questions }`, where `questions` is the text of the six questions, for the teacher, and the criteria stay inside `sealed`. The problems are those of `/api/material`.

The spend check, scrape and exam generation share the route's 55-second deadline. Exam generation uses the time remaining after the scrape, up to 40 seconds.

## `POST /api/digest`

Sends a teacher the summary of one of their Pupilo Escola classes by e-mail, with Resend, from `turma@usepupilo.com`. The route checks that the Supabase session is non-anonymous and belongs to the class owner, reads `class_overview` using that session, and sends only to the account's confirmed e-mail. Coordinator access to the overview alone does not authorize a send. The subject strips line breaks and control characters from the class name. The e-mail holds class numbers only: the three questions the class missed most, with how many pupils missed each, and how many students each reason for a look applies to (more than half of the answers across the latest assignment rounds missed, 3 or more open doubts, more than half the facts pasted, a week with no lesson, nothing taught). It names no student and never carries a criterion or a right answer; the details stay in the signed-in panel. Three sends per class every ten minutes, counted after the class is read, per server instance. Answers `404` until `RESEND_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set.

Body: `{ classId, token, locale }`: the class's id, the Supabase access token, and the e-mail language. Any `to` field is ignored. Answer: `{ "sent": true }`, or `{ "sent": false, "wait": true }` over the limit.
