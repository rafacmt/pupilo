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
