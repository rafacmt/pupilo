# Benchmark with simulated students

Script: `npm run benchmark` (`scripts/benchmark.ts`), model `claude-haiku-5-5`. Every student in this benchmark is synthetic: a fixed script, not a person and not a model. No real student took part, and nothing here measures learning.

## What it is

A simulated student is a persona: a fixed list of messages built from one of the three prepared exams in `data/exams/`. Because the script is known in advance, which exam questions its teaching covers is known too. That is the ground truth: the grade each question should get if the pupil answers only from what it was taught.

Each session runs the engine in `lib/core/`, the code behind the app's routes, and not the routes or the screens. The persona's messages go through the lesson turn (`teach`) one by one, the pupil then answers the six questions of the prepared exam (`answerOne`), and the examiner grades each answer against its criterion. The script adds no prompt of its own.

| Persona | What it sends | Expected |
| --- | --- | --- |
| `complete` | The whole teaching, one fact per message | Every question right |
| `partial` | Part of the teaching | Only the covered questions right |
| `misconception` | One wrong fact, then the partial teaching | The question of the wrong fact wrong |
| `paster` | The whole teaching in one message | Every question right |
| `chatty` | The whole teaching with small talk and requests between the facts | Every question right |

Five personas on three topics make fifteen sessions. The personas are scripts because a model playing a student tends to teach from what the model knows rather than from its profile, which would raise the scores (Do et al., 2026, <https://arxiv.org/abs/2605.12748>, read as an abstract only).

## What it measures

- **Model spend per completed session:** call attempts and reported input and output tokens, for the lesson and for the exam, counted in `lib/core/model.ts` by `metered`. Through the Claude Code CLI it also records the cost the CLI reports; through the API dollar cost is unavailable (`null`), not zero.
- **Score against teaching:** the exam score per persona, and how many covered questions were graded right.
- **Agreement with the ground truth:** accuracy and Cohen's kappa (agreement beyond what chance would give) between the grade and the expected grade. A false accept is a right grade on a question the persona did not teach: knowledge leakage or a grader error. A false reject is a wrong grade on a taught question: the pupil did not find the fact, or the grader refused a correct answer. The number does not separate the two causes.

When the `misconception` persona teaches both the right and the wrong fact for one question (photosynthesis), that question has no expected grade and stays out of the agreement.

## Results

Not run yet. The script writes `experiments/benchmark-results.json`, marked `"synthetic": true`, with one entry per session: the grade of each question, whether the pupil abstained, and the spend. It holds no criterion and no answer text.

`--max-calls N` (a non-negative integer, 600 by default) stops new sessions once N calls to the model wrapper have started, including attempts in failed and in-progress sessions. The total includes those attempts but excludes retries inside the provider SDK. Sessions already under way finish, so the total can exceed N. Failed and skipped sessions are reported separately; averages without samples are unavailable (`null`).

## Limits

- It is an engine benchmark. The route's input limits, its rate limit and what the screen does before a message is sent are outside it. The `paster` persona shows this most: in the app a long paste makes the pupil ask once for the user's own words, and the route refuses a message over 500 characters, which two of the three pasted scripts are (633 and 679 characters). Its sessions measure what the engine does with one long message, not what a student who pastes meets in the app.
- Scripted students are cooperative and uniform. A real student writes differently, goes off topic and answers the pupil's questions; the spend of a real class will differ.
- The exams are the three hand-written ones, in Portuguese. Generating an exam (seven calls in one measured session) is outside this measure.
- Each session is one sample of a model that is not deterministic.
- The ground truth says what the script covers, not what a careful human grader would decide for each answer.
