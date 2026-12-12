# Pupilo Escola: the class backend

Pupilo Escola is the school side of Pupilo: a teacher owns a class, students join it with a code and a first name, and the teacher's panel shows each student's results and the questions the class misses most. The lesson and the exam are the same as in the app; this backend only stores the class and what its students' pupils did.

The backend is a Supabase project (Postgres with row level security, RLS: every row is filtered by who is asking). The schema is in [`supabase/migrations/`](../supabase/migrations). There is no server of our own in between: the browser talks to Supabase with the public (publishable) key and the user's session.

## Accounts

- **Anonymous sessions only, today.** A teacher trying the demo and a student joining a class both get an anonymous Supabase session: no e-mail, no password, no CAPTCHA. Supabase marks it with the `is_anonymous` claim.
- An anonymous session may own at most 5 classes (trigger `classes_limit_anonymous`), and its classes are marked `is_demo`.
- Sign-ins are limited by Supabase Auth to 300 anonymous sign-ins per hour per IP address.

## Tables

| Table | One row is | Who reads it | Who writes it |
| --- | --- | --- | --- |
| `classes` | a class, with its `join_code` (`PUP-` and 6 characters) | its teacher, its members | its teacher |
| `members` | a student in a class, by first name; `user_id` is null for the demo's fictional students | the student themself, the teacher | `join_class()` only; the teacher may remove one |
| `assignments` | a topic to teach, with a due date, the sealed exam and the question list | the class (without `questions`) | the teacher |
| `pupils` | one student's pupil for one assignment: facts as taught (with how: typed, spoken, pasted), `stats`, level | the student, the teacher | the student |
| `attempts` | one exam question of one round: accepted or not, and the score the student predicted | the student, the teacher | the student |
| `insights` | an aggregate kept for the e-mail summary | the teacher | the teacher |

No table holds a grading criterion or a right answer. `assignments.sealed_exam` is the AES-GCM text that only the exam route can open with `ANSWER_KEY_SECRET`. `assignments.questions` is question text only, and the `authenticated` role has no column privilege on it: the teacher gets it through `class_overview`, and a student sees a question only when their pupil is asked it. Nobody signed out (`anon`) has any privilege on any table.

## Functions

| Call | Does |
| --- | --- |
| `join_class(p_code, p_name)` | Adds the caller to the class with that code under that first name (1 to 40 characters), or renames them if they already joined. Returns `class_id`, `member_id`, `class_name`, `subject`. |
| `seed_demo()` | Gives the caller a demo class "7º A", Ciências, with one assignment (Fotossíntese, six questions) and 8 fictional students with facts, doubts and a first exam. Calling it again returns the same class. Returns `class_id`, `join_code`, `class_name`. |
| `class_overview(p_class)` | For the class's teacher only: the class, its assignments with their questions, each student's counts (facts, pasted, open doubts, level, last activity, latest score, predicted score) and the gaps, the questions of the latest rounds ordered by the share not accepted. |

All three are `security definer` with an empty `search_path`, callable by signed-in users only. The policies' helpers live in the `private` schema, which the API does not expose.

## Use it over HTTP, as an agent

Everything below is plain HTTPS. `KEY` is the public publishable key, `sb_publishable_P5kCGXGK96ctwsmxfPfBDw_UN0IyW0t`, and `BASE` is `https://eagjzduewilmxegjviha.supabase.co`.

1. Start an anonymous session:
   ```sh
   curl -s -X POST "$BASE/auth/v1/signup" -H "apikey: $KEY" -H 'Content-Type: application/json' -d '{}'
   ```
   The answer's `access_token` is the session; send it as `Authorization: Bearer <token>` below.
2. As a teacher, create the demo class:
   ```sh
   curl -s -X POST "$BASE/rest/v1/rpc/seed_demo" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{}'
   ```
3. Read the panel: `POST $BASE/rest/v1/rpc/class_overview` with `{"p_class": "<class_id>"}`.
4. As a student, start another anonymous session and join with the code: `POST $BASE/rest/v1/rpc/join_class` with `{"p_code": "PUP-XXXXXX", "p_name": "Lia"}`.
5. Read the class's assignments: `GET $BASE/rest/v1/assignments?select=id,topic,due_at,kind`.

The same flow in the browser starts at `/escola`.

## Screens

- `/escola` (and the top of `/teacher`, "Turma" in the menu): `components/escola/DemoTeacher`. The button "Entrar como professor demo" opens an anonymous session, calls `seed_demo()` and shows the class code on screen (`data-testid="join-code"`), with a link to the panel. A teacher who already has classes in this browser sees them listed.
- `/escola/turmas/[id]`: `components/escola/ClassPanel`, the panel from `class_overview`: the code, four numbers (students, facts taught, open doubts, exams taken), "A turma trava aqui" with the three most missed questions, and each student with the latest score and what needs attention (`attention` in `lib/escola.ts`: more than half the facts pasted, 7 days without a lesson, or a prediction 3 above the result).
- `/class` with no link: `components/escola/CodeJoin`. The student types the code and a first name, joins on an anonymous session, sees the class's tasks and starts one, which creates the pupil in this browser and its row in `pupils`.

The browser client is `lib/supabase.ts`, which reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; without them the screens say the online class is off. The session is stored under `pupilo.escola.auth`, so "Apagar tudo" ends it.
