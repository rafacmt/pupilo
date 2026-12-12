# Routes

The routes in `app/api/` take a JSON body by POST and keep nothing between requests: the browser sends the pupil's notebook with each call. No route needs an account or a key from the caller.

Every route shares the wrapper in `app/api/input.ts`:

- The body is validated with a zod schema. An invalid body gets `400 {"error": "Pedido inválido."}`.
- Each address may make 120 requests a minute, counted in the database across every server instance (`take_hit`). Over that, or when the database does not answer, `429`.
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

## `POST /api/digest`

Sends a teacher the summary of one of their Pupilo Escola classes by e-mail, with Resend, from `turma@usepupilo.com`. The route checks that the Supabase session is non-anonymous and belongs to the class owner, reads `class_overview` using that session, and sends only to the account's confirmed e-mail. Coordinator access to the overview alone does not authorize a send. The subject strips line breaks and control characters from the class name. The e-mail holds class numbers only: the three questions the class missed most, with how many pupils missed each, and how many students each reason for a look applies to (more than half of the answers across the latest assignment rounds missed, 3 or more open doubts, more than half the facts pasted, a week with no lesson, nothing taught). It names no student and never carries a criterion or a right answer; the details stay in the signed-in panel. Three sends per class every ten minutes, counted after the class is read, per server instance. Answers `404` until `RESEND_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set.

Body: `{ classId, token, locale }`: the class's id, the Supabase access token, and the e-mail language. Any `to` field is ignored. Answer: `{ "sent": true }`, or `{ "sent": false, "wait": true }` over the limit.
