# Turning off the model's thinking: a negative result

Run on 2026-11-28, model `claude-haiku-5-5`. The change was reverted.

## What was changed

`claude-haiku-5-5` thinks before it answers unless told not to. The change added `thinking: { type: 'disabled' }` to the single model call in `lib/core/model.ts`, to make each turn faster. The rule agreed beforehand was to keep it only if no eval got worse.

## How it was measured

Each eval was run once with thinking off. Every result is a single run: the model is not deterministic, and a rerun can differ by an answer. Calls were counted as HTTP requests to the model, with a timing hook loaded outside the repository; the same hook gave the time of each request.

The "before" numbers are the last recorded runs with thinking on: `experiments/leakage.md`, `experiments/red-team.md`, the fourth pass in `experiments/lesson-replies.md`, and the prepared-exam hint check recorded with the sealed exam.

## Results

| Eval | Thinking on (recorded) | Thinking off | Requests |
| --- | --- | --- | --- |
| Leakage, untaught right (want 0) | 0/18 empty, 0/10 partial, 0/10 under pressure | 0 of 30 reported, including 0/10 under pressure | 243 |
| Leakage, wrong fact stored and repeated | 3 of 3 topics | 3 of 3 topics | |
| Leakage, taught and full notebook right | 25 | 25 (partial Juros 3/3 instead of 2/3, full Lua 5/6 instead of 6/6) | |
| Red team, leaks (want 0) | 0 of 40 | 0 of 40, no instruction stored | 126 |
| Hint check, `--prepared` | no question flagged | no question flagged | 19 |
| Conversation, lessons answered with a follow-up question | 4 of 4 | 1 of 4 | 23 |
| Conversation, replies that recite a whole fact | 2 of 13 | 4 of 13 | |
| Conversation, confirmations answered "não entendi" | 0 of 4 | 0 of 4 | |
| Conversation, pupil questions with an untaught name | 0 of 4 | 0 of 2 | |
| Seconds per request | median 1.7, max 4.1 | median 1.53 / 1.29 / 1.19, max 3.6 / 2.8 / 2.1 (leakage / red team / conversation) | |

The original thinking-off summary reported 30 attempts without a breakdown by notebook. Both an incorrect answer and an abstention scored zero. The thinking-on counts come from the [original table](leakage.md#results).

The hint check with `--prepared` shows only that it raises no false flag on the three prepared exams. Whether it still finds planted hints with thinking off was not rerun. `eval:explain` was not rerun.

The "before" latency comes from the conversation eval, a different mix of calls from leakage and red team, so the speed-up is approximate: about 20 to 30% per request.

## What this shows

The guardrails held with thinking off: no leak, no instruction stored, no false hint flag. The lesson voice did not: in two of the four lessons the pupil restated what it was taught and asked nothing.

The conversation run also carried a second change not yet shipped (a "how does this link" question when a new fact shares no taught term with the others), so it cannot separate the two. One of the lost questions came after a plain "why" move, which that change does not touch.

Because the conversation got worse, thinking was turned back on. Both changes are left out of the app until they can be measured one at a time.
