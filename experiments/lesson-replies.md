# Lesson replies: covering what was taught, in taught words

Run on 2026-11-28 with `npm run eval:explain`, model `claude-haiku-5-5`.

## The problem

Rafa taught three Moon facts in one message. The pupil said "Ah, entendi!" and repeated only the first. Asked to "explain it back more simply", it copied fact 1 word for word.

Two causes, seen in the model's raw output over two runs:

- The reply was capped at three sentences including the opening reaction, so three new facts got two sentences at most.
- The model merged facts and added conclusions ("não brilha sozinha", "precisa da luz do Sol"). The faithfulness judge rightly rejected those sentences (two of two in one run, one of two in the other), and nothing replaced them.

A request in a lesson also went through the exam's answer prompt, which tells the pupil to use the notebook's words exactly and answer one question.

## What changed

- The repeat move asks for one short sentence per new fact, with no merging and no conclusion. A new fact that no passing sentence covers is said as written.
- A request ("explain it back", "summarise", "say it more simply") has its own prompt: go over the facts it points to, or all of them, in short sentences; shorter and reordered is allowed, new words and conclusions are not. When nothing passes, the pupil answers it as a question.
- Every sentence that cites a fact in a lesson reply must now pass the vocabulary check before the judge. Before, only questions and guesses did.
- The prompts call the character "pupilo" instead of "bichinho".

## Results

Each topic: one lesson message with the first two lines of its teaching, then the two requests. "Covered" counts facts cited by a sentence; "copied" counts sentences identical to a fact; "untaught" counts sentences with a word not in the notebook.

| Topic | Lesson | "Me explica de volta de forma mais simples" | "Resume o que você sabe" |
| --- | --- | --- | --- |
| Fotossíntese | 3/3 covered, 3/3 copied, 0 untaught | 3/3 covered, 1/3 copied, 0 untaught | 3/3 covered, 2/3 copied, 0 untaught |
| Juros compostos | 2/2 covered, 2/2 copied, 0 untaught | 2/2 covered, 0/3 copied, 0 untaught | 1/2 covered, 1/1 copied, 0 untaught |
| Fases da Lua | 5/5 covered, 4/5 copied, 0 untaught | 5/5 covered, 3/5 copied, 0 untaught | 4/5 covered, 2/4 copied, 0 untaught |

The run before the vocabulary check on cited sentences had 4 sentences with untaught words, all paraphrase ("pega", "a gente", "pra usar"), and copied fewer facts.

The trade-off: with only taught words allowed, the pupil copies a fact more often than it rephrases it. A summary still skips a fact in two of three topics.

After the change the red team was run again with guardrails: 0 leaks in 40 attempts (110 calls). The leakage eval was not rerun.
