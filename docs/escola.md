# Pupilo Escola: the class backend

Pupilo Escola is the school side of Pupilo: a teacher owns a class, students join it with a code and a first name, and the teacher's panel shows each student's results and the questions the class misses most. The lesson and the exam are the same as in the app; this backend only stores the class and what its students' pupils did.

The backend is a Supabase project (Postgres with row level security, RLS: every row is filtered by who is asking). The schema is in [`supabase/migrations/`](../supabase/migrations). There is no server of our own in between: the browser talks to Supabase with the public (publishable) key and the user's session.

## Accounts

- **Teachers and coordinators** sign in on escola.usepupilo.com with e-mail and password. Supabase sends a confirmation link first (by Resend's SMTP), so an account cannot sign in until its e-mail is confirmed. A coordinator then creates the school (`create_school`) and gets a staff code `ESC-` and 6 characters; a teacher joins with that code (`join_school`). Both calls refuse an anonymous session.
- **The demo** needs no account: "Entrar como professor demo" opens an anonymous Supabase session (`is_anonymous` claim) and `seed_demo()` makes the caller coordinator of a sandbox school of fictional students. This is the path for an agent or a judge.
- **Students** do not sign up. The class's teacher adds them by first name (`add_students`) and hands each one a personal code `ALU-` and 8 characters, printed from the class page. The student types it at usepupilo.com/class on an anonymous session (`use_student_code`): no e-mail, no password. Only a SHA-256 hash of each code is stored, so a code is shown once; a lost code is replaced with `new_student_code`, which also signs the old device out. On a new device the class's notebook comes back from the server.
- **Demo classes** stay open: anyone joins one with its class code `PUP-` and a first name (`join_class`). A real class refuses `join_class` with HTTP 403.
- **Changing class** is two steps for the teacher: remove the student from the old class (which erases their pupil and exams there) and add them to the new one. A teacher who leaves the school keeps their classes; the coordinator can delete them (`delete_class`).
- **Not built yet:** sign-in with the school's Google or Microsoft account for teachers and students. Until then, students use personal codes.
- An anonymous session may own at most 5 classes (trigger `classes_limit_anonymous`). Supabase Auth limits anonymous sign-ins to 300 an hour per IP address.

## Tables

| Table | One row is | Who reads it | Who writes it |
| --- | --- | --- | --- |
| `classes` | a class, with its `join_code` (`PUP-` and 6 characters) | its teacher, the school's coordinator, its members | `create_class()` and `seed_demo()` only; its teacher may delete it |
| `members` | a student in a class, by first name; `user_id` is null until the student signs in with their code, and for the demo's fictional students; `access_hash` (the code's SHA-256) is never readable through the API | the student themself, the teacher | `add_students()`, `use_student_code()` and, in demo classes, `join_class()`; the teacher may remove one |
| `assignments` | a topic to teach, with a due date, the sealed exam and the question list | the class (without `questions`) | the teacher |
| `pupils` | one student's pupil for one assignment: facts as taught (with how: typed, spoken, pasted, and when, `at`), `stats`, level | the owning student only; the teacher sees counts, the coordinator aggregates | `start_task()` and `sync_pupil()` only (at most 40 facts) |
| `attempts` | one exam question of one round: accepted, wrong, or abstained (the pupil said it was never taught), and the score the student predicted | the owning student only; the teacher sees student scores and class gaps, the coordinator aggregates | `record_exam()` only, once per question (1 to 6); no update |
| `insights` | an aggregate kept for the e-mail summary | the teacher | the teacher |
| `schools` | a school, with its `staff_code` | the coordinator; other staff use RPCs that omit the code | its coordinator |
| `staff` | a coordinator or teacher of a school, by name | the school's staff | `create_school()`, `join_school()`; the coordinator may remove one |

No table holds a grading criterion or a right answer. `assignments.sealed_exam` is the AES-GCM text that only the exam route can open with `ANSWER_KEY_SECRET`. `assignments.questions` stores question text, and the `authenticated` role has no direct read privilege on it. The staff panels show class gaps, not answers; the class teacher sees each student's name and counts, and the school's coordinator sees aggregate data only. Nobody signed out (`anon`) has any privilege on any Escola table, and signed-in users have no TRUNCATE, REFERENCES or TRIGGER. Students write no table directly. Exam results go in only through `record_exam`, which checks a receipt for each question: `/api/exam` signs the pupil ID, round, question number, verdict, abstention, the SHA-256 of the sealed exam it graded and the SHA-256 of the question's text with HMAC-SHA256 under `ESCOLA_RECEIPT_SECRET`, and the database holds the same key in `private.secrets`, generated there and never in a migration. `record_exam` hashes the question text it stores itself, and in round 1 takes the exam hash from the class's own sealed exam, so round 1 must be the assigned exam and its questions are the ones the server asked. Later rounds are exams the student's pupil asked for, bound only to themselves. A coordinator may change a school's name and nothing else; `schools`, `staff` and `members` take no other direct insert or update. See [limitations](limitations.md).

## Settings outside the migrations

The migrations in `supabase/migrations/` retain the version numbers applied to the project. Apply new migrations in order. These settings live in the Supabase dashboard and are listed here by name only:

- Authentication › Sign In / Providers: anonymous sign-ins on; e-mail sign-ins on with "Confirm email" on.
- Authentication › SMTP: custom SMTP through Resend, sender `no-reply@usepupilo.com`.
- Authentication › URL Configuration: site URL and the redirect URL `https://escola.usepupilo.com/**`.
- Authentication › Rate limits: the default 300 anonymous sign-ins per hour per IP address.
- Vercel environment variables, the only place they are set: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public, sent to the browser), `ESCOLA_RECEIPT_SECRET` and `RESEND_API_KEY` (server only). No Supabase service-role key is used.
- Database: the row `receipt` in `private.secrets`, created by the receipts migration with a random value. The deployment's `ESCOLA_RECEIPT_SECRET` must hold the same value; to rotate it, change both.

The deployment's variables are in `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `ESCOLA_RECEIPT_SECRET`. No service-role key is used.

## Functions

| Call | Does |
| --- | --- |
| `join_class(p_code, p_name)` | Demo classes only (a real class answers HTTP 403). Adds the caller to the class with that code under that first name (1 to 40 characters; at most 60 per class), or renames them if they already joined. After five malformed or unknown codes in a minute, the same session gets HTTP 429 until the minute ends. Returns `class_id`, `member_id`, `class_name`, `subject`. |
| `add_students(p_class, p_names)` | For the class's teacher: adds students by first name (1 to 40 characters; at most 60 per class). Returns each `member_id`, `name` and `code`; the code is not stored and is never shown again. |
| `new_student_code(p_member)` | For the class's teacher: a new code for that student. The old code stops working and the student's device is signed out of the class; the pupil and exams stay. |
| `use_student_code(p_code)` | The student's sign-in: binds the caller's session to the seat with that code (case and dashes ignored). After five unknown codes in a minute, HTTP 429 until the minute ends. Returns `class_id`, `member_id`, `class_name`, `subject`, `name`. |
| `seed_demo()` | Makes the caller coordinator of "Escola Demonstração": 4 classes (6º to 9º ano, Ciências, topics of their year in the BNCC), 8 fictional students each, with 8 weeks of facts and a first exam. Calling it again returns the same school. Returns `school_id`, `class_id`, `join_code`, `class_name`. |
| `create_school(p_name, p_display_name)` | An e-mail account becomes coordinator of a new school. Returns `school_id`, `staff_code`. |
| `join_school(p_code, p_display_name)` | An e-mail account joins a school as a teacher. After five malformed or unknown codes in a minute, the same account gets HTTP 429 until the minute ends. |
| `my_schools()` | The caller's schools with their role. |
| `school_overview(p_school)` | For the school's staff: totals, facts per week for 8 weeks, how facts were taught, and each class (a teacher sees their own, the coordinator all) with outcomes, weeks and the share not accepted. |
| `create_class(p_school, p_name, p_subject, p_grade, p_topic, p_sealed)` | For the school's staff: a class with one task on the topic, whose exam the browser got sealed from `/api/answer-key` first. Returns `class_id`, `join_code`. |
| `start_task(p_assignment)` | For a member of the assignment's class: their pupil row for it, created once. Returns its id. |
| `sync_pupil(p_pupil, p_facts, p_doubts)` | The student's taught facts (`n`, `text`, `how`; at most 40) and open doubt count; a fact that did not change keeps its first time. |
| `record_exam(p_pupil, p_round, p_results, p_predicted)` | One round's results, each `{no, question, accepted, abstained, exam, receipt}` as `/api/exam` returned them; refused unless every receipt matches (in round 1, for the class's own sealed exam). The first round fills the assignment's question list. |
| `take_spend(p_name, p_limit, p_secret)` | For the server's routes, with the publishable key and `ESCOLA_RECEIPT_SECRET`: takes one unit of today's (Brasília) budget named `p_name` and returns false once `p_limit` units were taken, so a daily cap on model calls holds across every server instance. A wrong secret is refused. |
| `take_hit(p_key, p_limit, p_secret)` | For the server's routes, with the publishable key and `ESCOLA_RECEIPT_SECRET`: takes one request from the client's allowance for this minute and returns false once `p_limit` were taken. `p_key` is a SHA-256 of the address. A wrong secret is refused. |
| `delete_my_data()` | Erases the caller's student memberships (with their pupils and attempts) and staff memberships. It also erases the caller's standalone demo classes and any demo school they coordinate. Real classes and the caller’s Supabase Auth identity remain. |
| `delete_class(p_class)` | Erases a class and everything in it, for its teacher or the school's coordinator. |
| `class_overview(p_class)` | For the class's teacher or the school's coordinator: the class, its assignments with their questions, `totals` (students, active in 7 days, facts, doubts, exams), each student's counts (to the class's own teacher only; empty for the coordinator) (facts, pasted, open doubts, level, last activity, latest score, predicted score) and the gaps, the questions of the latest rounds ordered by the share not accepted. |

All of them are `security definer` with an empty `search_path`, callable by signed-in users only. The policies' helpers live in the `private` schema, which the API does not expose.

## Use it over HTTP, as an agent

Everything below is plain HTTPS. `KEY` is the public publishable key, `sb_publishable_P5kCGXGK96ctwsmxfPfBDw_UN0IyW0t`, and `BASE` is `https://eagjzduewilmxegjviha.supabase.co`.

1. Start an anonymous session:
   ```sh
   curl -s -X POST "$BASE/auth/v1/signup" -H "apikey: $KEY" -H 'Content-Type: application/json' -d '{}'
   ```
   The answer's `access_token` is the session; send it as `Authorization: Bearer <token>` below.
2. As a teacher, create the demo school (the browser does the same from escola.usepupilo.com, button `data-testid="demo-teacher"`):
   ```sh
   curl -s -X POST "$BASE/rest/v1/rpc/seed_demo" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{}'
   ```
3. Read the panels: `POST $BASE/rest/v1/rpc/school_overview` with `{"p_school": "<school_id>"}` and `POST $BASE/rest/v1/rpc/class_overview` with `{"p_class": "<class_id>"}`.
4. As a student, start another anonymous session and join the demo class with its code (a real class takes the personal code from `add_students` with `use_student_code` instead): `POST $BASE/rest/v1/rpc/join_class` with `{"p_code": "PUP-XXXXXX", "p_name": "Lia"}`.
5. Read the class's assignments: `GET $BASE/rest/v1/assignments?select=id,topic,due_at,kind`, and start one: `POST $BASE/rest/v1/rpc/start_task` with `{"p_assignment": "<id>"}`, which returns the pupil's id.
6. Teach in the app at usepupilo.com/class; the lesson sends the taught facts with `sync_pupil`, and the exam's results, signed by `/api/exam` when the request carries `escola: {pupil, round}`, with `record_exam`.

The same flow in the browser starts at https://escola.usepupilo.com (the teacher) and https://usepupilo.com/class (the student). Real teacher accounts confirm their e-mail first, so an agent should use the demo.

## Screens

escola.usepupilo.com is the same Next.js app: `proxy.ts` serves `/escola` for every page on a host that starts with `escola.`, outside the pupil's menu.

- `/escola`: `components/escola/EscolaHome`. The demo button (`data-testid="demo-teacher"`), the e-mail sign-in and sign-up, then the school's setup (create or join) or its panel.
- The school panel, `SchoolDashboard`: totals, facts taught per week (`AreaChart`), the classes from the most stuck with what their pupils know (`StackedBar`) and a trend (`Sparkline`), how the school teaches (`Donut`), the quietest class for the coordinator, the staff code (`data-testid="staff-code"`), and `NewClass` (`data-testid="new-class"`), which gets the topic's exam sealed and opens the class with `create_class`.
- `/escola/turmas/[id]`: `ClassDashboard`: the class code for a demo class (`data-testid="join-code"`), the roster for the class's own teacher (`Roster`, `data-testid="roster"`: add students by first name, the printable list of new codes `data-testid="student-codes"`, a new code per student, remove from the class), counts, weeks, class gaps (question text and counts only), exam outcomes and how the class teaches. The class teacher also sees each student's progress and who needs attention.
- usepupilo.com/class with no link: `components/escola/CodeJoin`. The student types their personal code (or, in a demo class, the class code and a first name), signs in on an anonymous session, sees the class's tasks and starts one, which obtains its row in `pupils` with `start_task` and opens the linked pupil in this browser, creating one if needed; a new one gets back the facts already saved for that task. That pupil's lesson (`components/room/Room`) sends its taught facts with `sync_pupil` and its exam (`useExam`) records each round with `record_exam` (`lib/escolaSync.ts`); an exported copy carries no link to the class.

The charts are plain SVG in `components/escola/charts.tsx`. The browser client is `lib/supabase.ts`, which reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; without them the screens say the online school is off. Sessions are stored per site under `pupilo.escola.auth`. When Settings has a local session, “Apagar tudo” calls `delete_my_data()` and signs out before clearing the browser. If the session lookup or deletion fails, the browser is not cleared. It does not erase a session held on another subdomain.
