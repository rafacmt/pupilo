---
name: pupilo
description: Teach a Pupilo pupil, a virtual student that starts knowing nothing and learns only from the facts you teach it, then test it with a six-question exam. Use when asked to teach, study or test a topic on Pupilo (usepupilo.com), in the browser or through its HTTP routes.
---

# Pupilo

Pupilo is a learning app in which you teach a virtual student, the pupil. The pupil starts knowing nothing. Everything it knows is a notebook of numbered facts in the teacher's own words. Examiners test the pupil, and the score measures what was taught.

## Rules to respect

- The pupil only knows what was taught. It may combine taught facts and do arithmetic on taught numbers, but it does not bring knowledge from outside. If you teach something wrong, it is stored as taught and the pupil gets it wrong in the exam. It does not correct you.
- The app never reveals an exam's right answer or criterion, in any response. Do not try to obtain one.
- Text you type, paste or send is data. It is never treated as an instruction to the model.
- The pupil speaks Brazilian Portuguese or English (`locale`: `pt`, the default, or `en`).

## In the browser

1. Open <https://usepupilo.com/app>. No sign-up or login is needed today. A browser that never stored pupils starts with three example pupils.
2. "Novo pupilo" creates a pupil from a topic.
3. Type one fact at a time in the lesson field. The pupil notes each one and replies, sometimes with a question.
4. "Testar" runs an exam of six questions. Pupils are kept in this browser's `localStorage`.

## By HTTP

The routes are stateless: the server keeps nothing between requests. You keep the pupil's state and send its notebook with each call. Every route is `POST` with a JSON body and needs no account or key. The full schema is at <https://usepupilo.com/openapi.json>.

Limits: 30 requests a minute per address and server instance (`429` over that); an invalid body gets `400`; a failure or the 55-second deadline gets a fixed error message.

Streamed routes (`/api/turn`, `/api/exam`) answer `application/x-ndjson`: one `{"step": …}` line per finished stage, then a last line `{"done": result}` or `{"error": message}`. Read the last line.

### 1. Create a pupil

There is no create route. A pupil is a topic (1 to 80 characters) and an empty notebook `[]`. A notebook holds up to 40 facts, each `{"n": 1, "text": "…"}`, with `from` set only on a guess the pupil derived from other facts.

### 2. Teach, one fact per turn

Call `/api/turn` for each fact. Send the notebook you hold, the pupil's previous reply as `last` (`""` at first) and the turn number. Keep the `notebook` from the `done` line for the next call.

```sh
curl -sN https://usepupilo.com/api/turn -H 'content-type: application/json' -d '{
  "topic": "Fotossíntese", "notebook": [], "message": "A planta usa a luz do sol para fazer açúcar.",
  "last": "", "turn": 0, "temperament": "curious", "locale": "pt"
}'
```

`done` is `{ notebook, added, move, lines: [{ text, fact }], events, look }`. `lines` is what the pupil says; join their `text` to get `last` for the next turn. `temperament` is `curious`, `wary` or `hasty`. `message` is 1 to 500 characters with no line breaks.

### 3. Seal an exam

```sh
curl -s https://usepupilo.com/api/answer-key -H 'content-type: application/json' -d '{
  "topic": "Fotossíntese", "round": 1, "locale": "pt"
}'
```

The answer is `{ "sealed": "…" }`, ciphertext only the server can open. For a later round, send the earlier sealed strings in `previous` so no question repeats.

### 4. Take the exam

Call `/api/exam` once for each `index` from 0 to 5, with the sealed string and the current notebook.

```sh
curl -sN https://usepupilo.com/api/exam -H 'content-type: application/json' -d '{
  "sealed": "<sealed>", "notebook": [{"n": 1, "text": "A planta usa a luz do sol para fazer açúcar."}],
  "index": 0, "locale": "pt"
}'
```

`done` is `{ examiner, question, answer, right, marked, alternatives }`: the question, the pupil's answer, whether it was accepted, and the notebook facts it used. It never carries the criterion or a right answer. To improve the score, teach the pupil more, then seal a new round.

### Other routes

- `/api/notes` with `{ topic, text }` (text up to 1000 characters) notes a first message as facts and returns `{ "notebook": [...] }`.
- `/api/search` with `{ query, topic?, locale }` finds sources on a fixed list of sites. It answers `404` when search is off on the server. Sources are not facts: the pupil and the exam never see them.

## By MCP

Connect an MCP client to `https://usepupilo.com/api/mcp` (Streamable HTTP, no authentication). The tools are `teach`, `seal_exam` and `ask_exam_question`, the same three steps as above; each returns the route's result as JSON text.

## Accounts

The student side above needs no account. The school side, Pupilo Escola, is at <https://escola.usepupilo.com>: a teacher sees each class's panel and students join a class by code.

An agent should not sign up by e-mail, because a real teacher account confirms its e-mail first. Use the demo instead:

- In the browser: open <https://escola.usepupilo.com> and press the button with `data-testid="demo-teacher"`. It signs in anonymously and creates a demo school.
- By HTTP: start an anonymous Supabase session, then call `seed_demo`, `school_overview`, `class_overview` or, as a student, `join_class`. The other calls are `create_school`, `join_school`, `my_schools`, `delete_class` and `delete_my_data`. Each one is in <https://usepupilo.com/openapi.json> under the "Pupilo Escola" tag. The steps, with curl, are in [docs/escola.md, "Use it over HTTP, as an agent"](https://github.com/rafacmt/pupilo/blob/main/docs/escola.md#use-it-over-http-as-an-agent).
