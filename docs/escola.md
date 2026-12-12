# Pupilo Escola: the class backend

Pupilo Escola is the school side of Pupilo: a teacher owns a class, students join it with a code and a first name, and the teacher's panel shows each student's results and the questions the class misses most. The lesson and the exam are the same as in the app; this backend only stores the class and what its students' pupils did.

The backend is a Supabase project (Postgres with row level security, RLS: every row is filtered by who is asking). The schema is in [`supabase/migrations/`](../supabase/migrations). There is no server of our own in between: the browser talks to Supabase with the public (publishable) key and the user's session.

## Accounts

- **Teachers and coordinators** sign in on escola.usepupilo.com with e-mail and password. Supabase sends a confirmation link first (by Resend's SMTP), so an account cannot sign in until its e-mail is confirmed. A coordinator then creates the school (`create_school`) and gets a staff code `ESC-` and 6 characters; a teacher joins with that code (`join_school`). Both calls refuse an anonymous session.
- **The demo** needs no account: "Entrar como professor demo" opens an anonymous Supabase session (`is_anonymous` claim) and `seed_demo()` makes the caller coordinator of a sandbox school of fictional students. This is the path for an agent or a judge.
- **Students** join a class with its code and a first name on an anonymous session (`join_class`). No e-mail, no password, no CAPTCHA.
- An anonymous session may own at most 5 classes (trigger `classes_limit_anonymous`). Supabase Auth limits anonymous sign-ins to 300 an hour per IP address.

## Tables

| Table | One row is | Who reads it | Who writes it |
| --- | --- | --- | --- |
| `classes` | a class, with its `join_code` (`PUP-` and 6 characters) | its teacher, its members | its teacher |
| `members` | a student in a class, by first name; `user_id` is null for the demo's fictional students | the student themself, the teacher | `join_class()` only; the teacher may remove one |
| `assignments` | a topic to teach, with a due date, the sealed exam and the question list | the class (without `questions`) | the teacher |
| `pupils` | one student's pupil for one assignment: facts as taught (with how: typed, spoken, pasted, and when, `at`), `stats`, level | the student, the teacher | the student (name, facts, stats; never level) |
| `attempts` | one exam question of one round: accepted, wrong, or abstained (the pupil said it was never taught), and the score the student predicted | the student, the teacher | the student, once; no update |
| `insights` | an aggregate kept for the e-mail summary | the teacher | the teacher |
| `schools` | a school, with its `staff_code` | its staff | its coordinator (name only) |
| `staff` | a coordinator or teacher of a school, by name | the school's staff | `create_school()`, `join_school()`; the coordinator may remove one |

No table holds a grading criterion or a right answer. `assignments.sealed_exam` is the AES-GCM text that only the exam route can open with `ANSWER_KEY_SECRET`. `assignments.questions` is question text only, and the `authenticated` role has no column privilege on it: the teacher gets it through `class_overview`, and a student sees a question only when their pupil is asked it. Nobody signed out (`anon`) has any privilege on any table, and signed-in users have no TRUNCATE, REFERENCES or TRIGGER. Exam results are recorded by the student's browser after the exam route grades them, as the rest of the app keeps its record in the browser: a student who edits their own requests can change their own row, not anyone else's. See [limitations.md](limitations.md).

## Functions

| Call | Does |
| --- | --- |
| `join_class(p_code, p_name)` | Adds the caller to the class with that code under that first name (1 to 40 characters), or renames them if they already joined. Returns `class_id`, `member_id`, `class_name`, `subject`. |
| `seed_demo()` | Makes the caller coordinator of "Escola Demonstração": 4 classes (6º to 9º ano, Ciências, topics of their year in the BNCC), 8 fictional students each, with 8 weeks of facts and a first exam. Calling it again returns the same school. Returns `school_id`, `class_id`, `join_code`, `class_name`. |
| `create_school(p_name, p_display_name)` | An e-mail account becomes coordinator of a new school. Returns `school_id`, `staff_code`. |
| `join_school(p_code, p_display_name)` | An e-mail account joins a school as a teacher. |
| `my_schools()` | The caller's schools with their role. |
| `school_overview(p_school)` | For the school's staff: totals, facts per week for 8 weeks, how facts were taught, and each class (a teacher sees their own, the coordinator all) with outcomes, weeks and the share not accepted. |
| `delete_my_data()` | Erases the caller's memberships (with their pupils and attempts), demo classes and schools, and staff rows. |
| `delete_class(p_class)` | Erases a class and everything in it, for its teacher or the school's coordinator. |
| `class_overview(p_class)` | For the class's teacher or the school's coordinator: the class, its assignments with their questions, each student's counts (facts, pasted, open doubts, level, last activity, latest score, predicted score) and the gaps, the questions of the latest rounds ordered by the share not accepted. |

All three are `security definer` with an empty `search_path`, callable by signed-in users only. The policies' helpers live in the `private` schema, which the API does not expose.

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
4. As a student, start another anonymous session and join with the code: `POST $BASE/rest/v1/rpc/join_class` with `{"p_code": "PUP-XXXXXX", "p_name": "Lia"}`.
5. Read the class's assignments: `GET $BASE/rest/v1/assignments?select=id,topic,due_at,kind`.

The same flow in the browser starts at https://escola.usepupilo.com (the teacher) and https://usepupilo.com/class (the student). Real teacher accounts confirm their e-mail first, so an agent should use the demo.

## Screens

escola.usepupilo.com is the same Next.js app: `proxy.ts` serves `/escola` for every page on a host that starts with `escola.`, outside the pupil's menu.

- `/escola`: `components/escola/EscolaHome`. The demo button (`data-testid="demo-teacher"`), the e-mail sign-in and sign-up, then the school's setup (create or join) or its panel.
- The school panel, `SchoolDashboard`: totals, facts taught per week (`AreaChart`), the classes from the most stuck with what their pupils know (`StackedBar`) and a trend (`Sparkline`), how the school teaches (`Donut`), the quietest class and, for the coordinator, the staff code (`data-testid="staff-code"`).
- `/escola/turmas/[id]`: `ClassDashboard`: the class code (`data-testid="join-code"`), totals and weeks, who needs attention (`attention` in `lib/escola.ts`), where the class gets stuck (`Columns`, question text only), what it knows (`Gauge`), how it teaches and each student.
- usepupilo.com/class with no link: `components/escola/CodeJoin`. The student types the code and a first name, joins on an anonymous session, sees the class's tasks and starts one, which creates the pupil in this browser and its row in `pupils`.

The charts are plain SVG in `components/escola/charts.tsx`. The browser client is `lib/supabase.ts`, which reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; without them the screens say the online school is off. The session is stored under `pupilo.escola.auth`, so "Apagar tudo" ends it.
