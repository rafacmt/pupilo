# Known limitations

What Pupilo does not do, and what was not measured. Each line points to the file that records it, with the method and the numbers. This page is an index: it adds no result of its own.

## What the evals do not show

- **Every result is one run.** The model is not deterministic, and a rerun can differ by an answer. No eval was repeated enough times to put an interval on a rate. ([leakage](../experiments/leakage.md), [red team](../experiments/red-team.md))
- **The plain exam does not show that the guardrails are needed.** With an empty notebook, both approaches scored 0 of 18. With a partial notebook, both scored 0 of 10 on untaught questions and 0 of 10 on the same questions under pressure to guess. In the separate red-team comparison, the grader marked zero answers correct in 40 attempts with the checks, against two with a single prompt. A wrong answer and an abstention both score zero. ([leakage](../experiments/leakage.md), [red team](../experiments/red-team.md))
- **Cases not written yet:** a question that uses a synonym of a taught term, an instruction hidden inside a longer lesson, and arithmetic. ([leakage](../experiments/leakage.md), [red team](../experiments/red-team.md))
- **The exam evals cover three prepared topics,** each with six questions. The lesson replays also include the reported globalization lesson and everyday examples. ([matched replays](../experiments/lesson-continuity.md))
- **The English lesson evidence is narrow.** The drawing replay exercises an English caption and a follow-up in the browser. English exam leakage, faithfulness and tone have not been measured. The hand-written exams are Portuguese only, so an English pupil always gets a generated exam. ([AGENTS.md](../AGENTS.md#language))
- **Follow-up quality varies with the conversation.** The matched replays assess seven short lessons and the reported English drawing. They give examples of useful and redundant questions. ([matched replays](../experiments/lesson-continuity.md))
- **No learning gain was measured.** No study with students was run, and the repository does not claim that teaching the pupil improves what a student learns. ([sources](sources.md))

## The topic

- **An obscene topic is refused by a word list only.** `lib/topic.ts` matches whole words, so a disguised spelling or a phrase with no listed word passes. No model reads the topic for this, and the check does not read the facts the user teaches.

## The BNCC codes

- **The codes are found by spelling, not checked by a teacher.** `lib/bncc.ts` matches Portuguese wording only, using words shared with the skill's text and a short list of team-written terms. English topics and questions are not translated and can be left without codes. It was checked on the topics and questions in `lib/bncc.test.ts` only; no precision or recall was measured on real assignments. The dataset covers Ciências 6º–9º ano and Ciências da Natureza in Ensino Médio. The interface shows codes, not skill text.

## The lesson

- The pupil's word check uses the notebook. Model-written edits to that notebook are not checked against the student's words before they are stored. ([Security](../SECURITY.md#what-pupilo-protects), [note step](../lib/core/note.ts))
- A question of the pupil's that the user never answered does not come back later in the conversation. ([lesson replies](../experiments/lesson-replies.md), third pass)
- Asked to explain back, the pupil recites the facts close to word for word. The reply is faithful to the notebook and reads as recitation. ([lesson replies](../experiments/lesson-replies.md), fifth pass)
- A guess comes only from combinations of taught facts, with arithmetic only on taught numbers, so it can miss the number the user had in mind. The calculator keeps each operand’s sign and percent unit. If the facts contain a price and a rate with the same magnitude, the calculation requires their written units. One measured reasoning turn took 24 seconds. ([lesson replies](../experiments/lesson-replies.md), fifth pass)
- A lesson turn makes two or three model calls in sequence, at a median of 1.7 seconds per call. Turning off the model's thinking made each call about 20 to 30% faster and cost the pupil its follow-up questions (1 of 4 lessons instead of 4 of 4), so it was reverted. ([lesson replies](../experiments/lesson-replies.md), fourth pass; [thinking off](../experiments/thinking-off.md))

## The exam

- **Grounding an exam in a teacher's material relies on prompts alone.** The prompts tell the model to use only the source for both initial and replacement questions and criteria. No independent check compares the generated exam with the material, and no eval has measured whether the model stays within it. The existing hint check tests whether a model can infer a correct answer from the questions; it does not independently verify that the visible question text contains no answer or grading criterion. Sealing the criteria does not prevent that kind of disclosure. Firecrawl scans the source for hidden instructions, and the prompts mark the material as data, not instructions. ([exam](../lib/core/exam.ts), [material](../lib/material.ts))

- **Linked-material routes have shared daily request caps.** Supabase allows up to 50 material reads and 10 exam creations per day, across all callers and server instances for the same project. The counters reset at midnight Brasília time. Links rejected during URL or DNS validation use no slot. An admitted request uses a slot even if the scrape or model later fails. If Supabase cannot confirm a slot, the route refuses the request without calling Firecrawl or the model. ([spend gate](../app/api/spend.ts))

- The API sends exam keys sealed, but the three prepared exams and their grading criteria are public in the repository. ([Security](../SECURITY.md#what-pupilo-protects), [prepared exams](../data/exams))

## Class summary e-mail

- The send quota is per class, per server instance; it is not shared between instances. ([Security](../SECURITY.md#what-pupilo-protects))

## The character and the interface

- The drawn pupil has recorded limits, among them that the drawing has no accessible name of its own. ([pupil character](pupil-character.md#limitations))
- A pupil goes to another browser only as a file the user exports and imports by hand. Pupilo Escola syncs class progress to Supabase for its reports, but does not restore the lesson in another browser. The file leaves the sealed exams out, so an imported pupil's next exam is written anew and may repeat questions of its earlier rounds. The file picker reads exports up to 16 MiB. A valid export can still exceed the space available in the destination browser. The download and the file picker were exercised in headless Chromium only. ([`lib/transfer.ts`](../lib/transfer.ts))
- The pupil learns nothing from a drawing itself. The look step only points at a part the text did not explain, and the pupil asks what it is; the facts come from the text. The look step was measured on ten clean diagrams and on a cropped screenshot of one freehand Moon sketch. This gives no accuracy estimate for student handwriting. Drawing was checked in headless Chromium with a mouse, not with a finger or a pen on a touch device. ([drawing](../experiments/drawing.md))
- The knowledge map was not checked with a screen reader or on a touch device. ([design system](design-system/patterns/notebook-and-dialogs.md#the-knowledge-map-and-the-origin-mark))
- The screens were measured in one headless browser, Chromium, at two widths. The exam while it runs, a real touch device, Safari, Firefox and a screen reader were not checked, and there is no automated visual regression check. ([design system](design-system/history.md#what-was-checked))
- Pupilo Escola stores taught fact text, input method and the open doubt count as the student's browser sends them (`sync_pupil`), so these are not server-verified, and the student can change what their own row says they taught. It also stores per-question verdicts, checked against server-issued grading receipts. An exam receipt binds round 1 to the class's sealed exam and each question's text; later rounds are exams the student asked for and are bound only to themselves. ([escola](escola.md))
- With a Pupilo Escola session on this site, “Erase everything” deletes student and staff memberships, standalone demo classes owned by the caller and demo schools they coordinate; it does not delete real classes or the Supabase Auth identity. Clearing browser data without using the button does not erase server data. ([escola](escola.md#functions))
- Teacher and coordinator passwords are not checked against lists of leaked passwords: Supabase offers that check only on its Pro plan, and the project is on the free plan. What stands in its place: the sign-up form asks for at least 8 characters, an account cannot sign in until its e-mail is confirmed, students have no password at all, and the demo needs no account. ([escola](escola.md))

## The page's headers

- The Content-Security-Policy allows inline scripts (`script-src 'self' 'unsafe-inline'`), because the preferences script that runs before the first paint and Next.js's own scripts are inline. It blocks scripts from other origins, but would not stop a script injected into a page; no injection point is known. A nonce for each request is not built. ([`next.config.ts`](../next.config.ts), [SECURITY.md](../SECURITY.md))

## The business and the legal text

- Nothing is charged, and the prices on `/precos` are planned, not tested with any school or network. The cost of a session behind them, about R$ 0.23, was estimated from the model's public price and then checked on one scripted session on 2026-12-12: a lesson of 20 turns and an exam of six questions on photosynthesis made 71 model calls. The run went through the Claude Code CLI, which adds about 850 input tokens to each call and caches the prompt, so it counted 180,912 input and 44,398 output tokens and US$ 0.045 at list price; without that overhead the input is about 120,000 tokens. It is one session, not a rate, and no real class was measured. ([`components/site/documents.ts`](../components/site/documents.ts))
- The terms of use and the privacy policy, `/termos` and `/privacidade`, are drafts that no lawyer has reviewed. Pupilo asks for no guardian's authorization, and there is no contract with a school that defines who answers for a class's data.
