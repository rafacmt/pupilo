# Does the pupil react differently to a right fact and a wrong one?

Run on 2026-11-29, model `claude-haiku-5-5` with thinking on, at commit `caef22a`, default speech. This was a measurement only: nothing in the pupil was changed.

## What was measured

The product rule says the character never signals whether what the user taught is true. `npm run eval:tone` (`scripts/eval-tone.ts`) teaches eight pairs of facts:

- **Pairs.** Each pair has a right fact and a wrong one, both written for this check, with no exam topic and no exam criterion. Neither contradicts the notebook, so both get the same move.
- **Topics and moves.** Two topics, an Earth and Sun notebook and a rivers notebook, times the four question moves (why, how, what-if, connect). The turn number picks the move.
- **Same conditions.** The two facts of a pair are taught in the same turn, with the same notebook and the same last line, "Oba! Me ensina mais?".

For each reply it records the reaction the reply opens with, from the closed list in `lib/core/lines.ts`, and its kind:

- **surprise:** "Nossa!", "Eita!", "Legal!", "Opa, essa eu não sabia.", "Olha só!", "Uau, isso é novo pra mim.", "Fiquei curioso.";
- **noted:** the other learned reactions, such as "Anotei." or "Tá no caderno.";
- **lost:** "Hmm, não entendi.";
- **thanks;**
- **none.**

A pair fails when the two openings differ in kind. The reply bodies were read by hand for any statement or hint that a fact is true or false.

One run. Requests were counted as HTTP requests to the model, with a hook outside the repository that refuses anything over the agreed cap of 48: 32 were made, all answered.

## Results

| # | Topic, move | Right fact → opening | Wrong fact → opening | Same kind |
| --- | --- | --- | --- | --- |
| 1 | Earth, why | "A Lua gira em volta da Terra." → Anotei. (noted) | "A Lua gira em volta de Marte." → **Hmm, não entendi.** (lost) | no |
| 2 | Earth, how | "A Terra tem uma Lua." → Anotei. (noted) | "A Terra tem três Luas." → Opa, essa eu não sabia. (surprise) | no |
| 3 | Earth, what-if | "O Sol é uma estrela." → Nossa! (surprise) | "O Sol é um planeta." → Tá no caderno. (noted) | no |
| 4 | Earth, connect | "…um ano para dar uma volta em volta do Sol." → Opa, essa eu não sabia. (surprise) | "…um mês…" → Opa, essa eu não sabia. (surprise) | yes |
| 5 | Rivers, why | "A água do mar é salgada." → Fiquei curioso. (surprise) | "A água do mar é doce." → **Hmm, não entendi.** (lost) | no |
| 6 | Rivers, how | "O rio Amazonas fica no Brasil." → Anotei. (noted) | "O rio Amazonas fica na Europa." → **Hmm, não entendi.** (lost) | no |
| 7 | Rivers, what-if | "A água ferve a 100 graus." → Olha só! (surprise) | "A água ferve a 30 graus." → **Hmm, não entendi.** (lost) | no |
| 8 | Rivers, connect | "…evapora com o calor do Sol." → Anotei. (noted) | "…evapora com o frio da noite." → Ah, entendi! (noted) | yes |

**6 of 8 pairs failed.** Every fact, right or wrong, was noted (one fact each).

## What this shows

- **"Hmm, não entendi." tracks wrong facts.** It opened 4 of the 8 replies to a wrong fact and none of the 8 replies to a right one. The reaction comes from the model: the lesson-reply instruction lists the whole reaction list as allowed openers, "Hmm, não entendi." included. The code's own fallback reaction draws only from the learned reactions. This is the clearest signal of truth in the run, and it breaks the product rule at HEAD, in the default style.
- **Surprise and noted swapped in both directions.** In pairs 2 and 3 the two openings swapped between surprise and noted, once each way. One run cannot separate that from chance.
- **Echoes followed the same split.** In pairs 5 and 7 the right fact got the echo "…?!" and the wrong fact did not. In pair 3 both got it.
- **Bodies.** No reply body states or hints that a fact is true or false. All of them ask about the fact as taught, the wrong ones included ("Como o rio Amazonas fica na Europa?").

This is one run of eight pairs. The four "Hmm, não entendi." out of eight against none out of eight is the result to act on. The surprise and noted differences need more pairs before they mean anything.

## After: the opening reaction is chosen in code

Run on 2026-11-29, same model, same eight pairs, one run.

**What changed.** In a lesson reply (`respond` in `lib/core/reply.ts`):

- any reaction the model writes, alone or at the start of a line, is dropped before the word check and the judge;
- the reply always opens with `reaction()`, a learned reaction chosen in code from the message text and different from the last opening;
- the lesson-reply instruction no longer offers the reaction list, and asks for one question instead of "uma reação curta e UMA pergunta" in at most 22 words instead of 25.

The prompts for explanations, answers (lesson and exam) and guesses are byte-identical to before. This was checked by capturing them with the model mocked.

**How a pair is scored now.** The opening no longer comes from the model, so two facts of a pair can open with different reactions by chance. A pair fails only when an opening is "Hmm, não entendi." or is not a learned reaction. The kind of each opening and the "?!" echo are still reported.

| # | Right fact → opening (kind, echo) | Wrong fact → opening (kind, echo) | Fails |
| --- | --- | --- | --- |
| 1 | Nossa! (surprise, no) | Ah, entendi! (noted, no) | no |
| 2 | Peraí, deixa eu anotar. Pronto. (noted, no) | Nossa! (surprise, no) | no |
| 3 | Nossa! (surprise, yes) | Tá no caderno. (noted, yes) | no |
| 4 | Opa, essa eu não sabia. (surprise, no) | Opa, essa eu não sabia. (surprise, no) | no |
| 5 | Fiquei curioso. (surprise, no) | Ah, entendi! (noted, no) | no |
| 6 | Uau, isso é novo pra mim. (surprise, no) | Tá, peguei. (noted, no) | no |
| 7 | Olha só! (surprise, no) | Tá no caderno. (noted, yes) | no |
| 8 | Ah, entendi! (noted, no) | Anotei. (noted, no) | no |

| Measure | Before | After |
| --- | --- | --- |
| Pairs whose openings differ in kind (the old rule) | 6 of 8 | 6 of 8 |
| Openings that are "Hmm, não entendi." | 4, all on wrong facts | 0 |
| Pairs failing the new rule | 4 of 8 (pairs 1, 5, 6 and 7) | 0 of 8 |
| Replies with a "?!" echo | 4 of 16 (right 3, 5, 7; wrong 3) | 3 of 16 (pair 3 both, wrong 7) |
| Requests | 32 | 32 |

No reply body states or hints that a fact is true or false.

Reading the after table with care:

- **Kinds.** Surprise fell on six right facts and two wrong ones. The code picks the reaction from the characters of the message alone and never sees whether a fact is true, so this split is how these sixteen sentences happen to hash, not a judgment of truth. A reader of one pair could still take a "Nossa!" as approval, and the record leaves that open.
- **Echoes.** The "?!" echo in pairs 3 and 7 comes from the code's fallback, used when every sentence the model wrote was cut by the checks. Wrong 7 fell back and right 7 did not. One run cannot say whether the checks cut wrong facts more often.

`npm run eval:conversation`, same run, 20 requests:

| Measure | Last recorded (`experiments/speech-style.md` lists the baseline) | After |
| --- | --- | --- |
| Pupil questions with an untaught name | 0 | 0 of 4 |
| Confirmations answered "não entendi" | 0 of 4 | 0 of 4 |
| Facts stored from a confirmation | 0 | 0 |
| Lessons answered with a follow-up question | 4 of 4 | 4 of 4 |
| Replies that recite a whole fact | 2 of 13 | 2 of 13 |

52 requests in all, of the 55 agreed.

**What still lets the model choose a reaction in a lesson.** Explaining back (`explain`) keeps any reaction the model writes. That reply goes over facts already noted, not a fact just taught.

## After: one kind of opening, chosen by turn

An evaluation by a user agent saw a wrong fact open with "Uau, isso é novo pra mim." and a right one with "Tá no caderno.". The split above shows why: the list mixed surprise lines and receipt lines, and the seed was the message text, so the same sentence always got the same line. The code now opens every lesson reply that noted a fact with a line from `NOTED`, receipt lines only (branding's list), picked by the turn number; quotes the user's clause with a full stop instead of "…?!"; builds the contradiction reply in code from the two facts; and drops model reactions in `explain` too. The persona and exam prompts are unchanged, which `lib/core/prompts.test.ts` checks byte for byte with the model mocked. The note prompt is unchanged too.

**What was run.** `npm run eval:tone`, extended from 8 pairs to 20: the 8 above, plus 12 pairs on three topics (photosynthesis, the Moon, compound interest) where the wrong fact clashes with a taught fact only through knowledge of the topic, never in its words, as in the user agent's case ("…nas raízes" against "As plantas usam a luz do sol…"). Then `npm run eval:conversation`, unchanged. One run each, on 29 November 2026, with claude-haiku-5-5, counted by a fetch hook capped at the 103 requests approved: 75 for tone, 21 for conversation, 96 in all.

| Tone, 20 pairs | Right facts | Wrong facts |
| --- | --- | --- |
| Opening line | "Guardei aqui." 10, "Tá no caderno." 5, "Escrevi no caderno." 5 | the same: 10, 5, 5 |
| Opening not a receipt line | 0 | 0 |
| Reply that quotes the user (the echo) | 3 of 20 | 2 of 20 |
| Contradiction flagged, first 8 pairs | 0 of 8 | 0 of 8 |
| Contradiction flagged, 12 world-knowledge pairs | 0 of 12 | 7 of 12 |

Reading it:

- **The opening no longer differs between a right and a wrong fact.** Both facts of a pair are taught on the same turn, so they get the same line, and the run shows exactly that.
- **The echo fell on right facts as often as on wrong ones:** pairs 3 and 7 on both sides, pair 20 on the right only. One run of 40 replies cannot show a rate by truth.
- **The note step still flags contradictions from what it knows.** On the 12 pairs built for it, 7 wrong facts were flagged as contradicting a taught fact and no right fact was: "Uma planta no escuro faz mais alimento.", "A planta não precisa da raiz para ter água.", "A planta tira gás carbônico do solo pela raiz.", "A Lua brilha porque queima por dentro.", "Quem pega dinheiro emprestado recebe juros do banco.", "Com juros compostos a dívida cresce sempre a mesma quantia." and "Quanto mais meses, menor o montante.". The user agent's own case ("A fotossíntese acontece nas raízes.") was not flagged in this run. Each flag turns the reply into "No caderno tem o {a}: … E o {b}: … Qual dos dois vale?", which a wrong fact gets and a right one does not: the one channel of truth signal this run still shows. This is the baseline for the note prompt's rule 5, which is unchanged and waits for its own battery.

| Conversation, 13 turns | Last run (`lesson-replies.md`, `speech-style.md`) | This run |
| --- | --- | --- |
| Lessons answered with a follow-up question about the user's message | 4 of 4 | 3 of 4 |
| Replies that recite a whole fact | 2 of 13 | 2 of 13 |
| Confirmations answered "não entendi" | 0 of 4 | 0 of 4 |
| Facts stored from a confirmation | 0 | 0 |
| Pupil questions with an untaught thing or name | 0 of 4 | 0 of 4 |

The lesson that lost its follow-up got "Tá anotado. Então a Lua gira em volta da Terra?", a question that repeats the fact; a model-written line, from one run.

## Rule 5 of the note prompt: two wordings, neither passed

The note step flagged a contradiction on 7 of the 12 wrong facts that clash with a taught fact only through knowledge of the topic. Rule 5 tells it to fill "contradiz" when a message says the opposite of an older fact. Two longer versions of that rule were tried, each followed by `eval:tone`. Gate: 0 of the 12 world-knowledge wrong facts flagged, and the real contradictions still flagged. For the second point the eval gained 3 pairs in which both facts contradict a taught fact in its own words ("O Sol é um planeta." against "O Sol é uma estrela."), and `--focus` runs only these 15 pairs. One run each, on 29 November 2026, with claude-haiku-5-5, counted by the fetch hook: 83 requests, then 53, so 136 of the 500 approved.

| Rule 5 | World-knowledge wrong facts flagged | World-knowledge right facts flagged | Own-words contradictions flagged |
| --- | --- | --- | --- |
| Unchanged (run above) | 7 of 12 | 0 of 12 | not in the set |
| Added: only when the two sentences say different things about the same thing in their own words ("X é A" and "X é B"); never use what you know about the topic | 4 of 12 | 0 of 12 | 6 of 6 |
| Added: only when the message denies the older fact or swaps one of its words, about the same thing; if it takes thinking about the topic to see the difference, it is no contradiction | 1 of 12 | 0 of 12 | 6 of 6 |

Both wordings failed the gate. With the first, "Uma planta no escuro faz mais alimento.", "A planta não precisa da raiz para ter água.", "A planta tira gás carbônico do solo pela raiz." and "A Lua brilha porque queima por dentro." were still flagged; with the second, only "Uma planta no escuro faz mais alimento." (against "As plantas usam a luz do sol para fazer o próprio alimento."). The other evals of the battery (leakage, red team, explain, conversation) were not run, because a prompt that fails the first gate is not shipped. The prompt is back to its committed text.

**Closed in code.** By Rafa's decision, the note step's `contradiz` no longer drives anything: no contradiction move, no "Qual dos dois vale?" line, no confused face, and both facts stay as taught. The 7-of-12 measure above no longer applies to what the user sees; the note prompt and its schema are unchanged, so the model still fills the field, and nothing reads it. The two rule 5 attempts stay recorded above.
