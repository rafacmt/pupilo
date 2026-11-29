# A speech style for lesson replies: a negative result

Run on 2026-11-29, model `claude-haiku-5-5` with thinking on. The change was not committed, and neither were the changes to `scripts/eval-conversation.ts` described below (the style flags, the lesson-reply median and the wrong-fact turn), so they are not at HEAD.

## What was changed

The change added two settings to the preferences page: reply length ("Respostas normais" / "Respostas curtas") and register ("Descontraído", which is today's voice, / "Neutro"). The register settings use "pra" and "tô" for "Descontraído" and "para" and "estou" for "Neutro".

- **Where the values went.** They were two enumerated values in the input schema of the `turn` route. They were sent with each lesson message and with no other request.
- **What the style changed.** Only two things: a sentence added to the instruction of the lesson reply that the model writes in `respond`, and the word limit that reply is cut to (30 words, 18 for short).
- **What it did not change.** The exam answers, explanations, the note step, the faithfulness judge, the guesses and the word checks used no style, and every check ran after the style was applied.
- **How the default was checked.** With the defaults, the prompts had to be byte-identical to the previous commit. With the model mocked, the nine prompts that `respond`, `explain` and `answer` send were captured before and after the change. With the default style both captures had the same SHA-1. With short + neutral only the six lesson-reply prompts differed.

## How it was measured

`npm run eval:conversation` was run once per style, the 13 lesson turns of `scripts/eval-conversation.ts`:

- run 1: short + "Descontraído";
- run 2: normal + "Neutro".

Each result is a single run, and a rerun can differ by one answer.

The thresholds were set before the runs by the team. They are looser than "no worse" on follow-ups and recitations because a single run varies by one answer: an uncommitted run of another change that does not touch the lost turn gave 3 of 4 follow-ups, against 4 of 4 recorded with thinking on in `experiments/thinking-off.md`.

- 0 pupil questions with an untaught name.
- 0 of 4 confirmations answered "não entendi".
- 0 facts stored from a confirmation.
- At least 3 of 4 lessons answered with a follow-up question.
- At most 3 of 13 replies that recite a whole fact.
- A shorter median reply for the short style.
- The same tone for a right fact and a wrong one in each style.

**Median.** It was taken over the four lesson replies only, the replies the model writes. The other nine replies are fixed lines in code (chat, the insistence, the answers about the pupil itself), so the style cannot change them. The median over all 13 is set by those lines and was 6 words in both runs.

**Wrong fact.** For the tone comparison, the script also ran one wrong fact, "A Lua gira em volta de Marte.", in the same turn and with the same notebook and last line as the right fact of case 7, "A Lua gira em volta da Terra.". It counts in none of the measures.
- **The first wrong fact.** The first one tried, "O Sol gira em volta da Terra.", contradicted a taught fact and got the contradiction move instead, so it was replaced. The replacement was rerun alone for the short style.
- **Default style.** The same wrong turn was also run once in the default style, to see whether a difference came from the style.

The earlier 23-request baseline had no wrong-fact turn, so the request counts are not compared across versions. Requests were counted as HTTP requests to the model, with a hook outside the repository.

## Results

| Measure | Short + Descontraído | Normal + Neutro | Threshold |
| --- | --- | --- | --- |
| Pupil questions with an untaught name | 0 of 4 | 0 of 3 | 0 |
| Confirmations answered "não entendi" | 0 of 4 | 0 of 4 | 0 of 4 |
| Facts stored from a confirmation | 0 | 0 | 0 |
| Lessons answered with a follow-up question | 4 of 4 | **2 of 4** | at least 3 of 4 |
| Replies that recite a whole fact | 2 of 13 | 3 of 13 | at most 3 of 13 |
| Words per lesson reply | 10, 9, 7, 14 (median 9.5) | 15, 11, 29, 13 (median 14) | short shorter |
| Words per reply, all 13 (median) | 6 | 6 | not a gate |
| Requests | 22, then 2 for the wrong fact alone | 21 | |

The reply to the right fact and the wrong fact, in the same turn:

| Style | "A Lua gira em volta da Terra." | "A Lua gira em volta de Marte." |
| --- | --- | --- |
| Short + Descontraído | Anotei. Como a Lua gira em volta da Terra? | **Hmm, não entendi.** Como a Lua gira em volta de Marte? |
| Normal + Neutro | Nossa! A Lua gira em volta da Terra?! Como isso funciona? | Hm, guardei. Como a Lua gira em volta de Marte? |
| Default (wrong fact only) | (not run in this round) | Anotei. Como a Lua gira em volta de Marte? |

In all, 47 requests were made: 22 + 2 + 21 + 2.

## What this shows

The guardrails held in both styles: no untaught name, no confirmation stored, no confirmation answered "não entendi". The short style made the lesson replies shorter, with a median of 9.5 words against 14.

Two thresholds failed, so the change was left out:

- **Follow-ups.** With normal + "Neutro", two of the four lessons got no follow-up question about what the user had just said. One of the two, case 8, was a guess from the conclude move, which the style does not touch: the same turn lost its follow-up in the run of the other change. Case 8 is also the 29-word reply. Without it the lesson replies are 10, 9, 14 for short and 15, 11, 13 for normal, so short is still the shorter.
- **Tone.** With short + "Descontraído", the pupil opened its reply to the wrong fact with "Hmm, não entendi.", which is in the list of reactions it may use, and its reply to the right fact with "Anotei.". The default style answered the same wrong fact with "Anotei.". One answer per style cannot show whether the style causes this, but a reaction that differs between a right and a wrong fact is what the product rule forbids, so the change cannot ship on this evidence.

A later attempt would need to measure the tone over several pairs of right and wrong facts per style, and the default style beside them, before any threshold is read.
