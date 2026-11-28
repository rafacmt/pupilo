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

## Second pass: reacting instead of reciting

Rafa found the replies robotic after the first pass. In his session the pupil recited two long facts whole, repeating their condition twice, and answered "isso mesmo, loucura né?" with "Hmm, não entendi". The causes, read in the code: the rule above that said every new fact as written; a confirmation that adds no fact fell into the "unclear" move; and a template question fitted a phrase that cannot stand alone ("E sem o próprio eixo?").

What changed: a lesson reply is a short reaction, one piece of what was taught, and a question when it is the pupil's turn, about 25 words at most. An echo of a few consecutive words of the user's message ("6 meses de escuridão total?!") is checked in code and needs no judge. A sentence that contains a whole fact of more than eight words is dropped. A confirmation that teaches nothing is chat, answered with one of five fixed lines, never the same twice in a row; the opening reaction also changes from one turn to the next. A template question is skipped when its phrase starts with a word such as "próprio" or "mesmo". When everything is cut, the pupil echoes the user and asks why. The persona's example no longer suggests a synonym, since the vocabulary check would cut it.

`npm run eval:conversation`, nine turns (the four from Rafa's session, three confirmations, two chat lines, three lessons), 18 calls:

| Measure | Before | After |
| --- | --- | --- |
| Confirmations answered "não entendi" | 1 of 1 in Rafa's session | 0 of 3 |
| Replies that recite a whole fact | 2 facts recited in one reply in Rafa's session | 1 of 9 |
| Words per reply | 60 in the reciting reply | 4 to 18 |

The run before the persona change used the code echo as fallback in three of nine turns, which read badly ("Isso existem as estações do ano?!"); after it, in none.

## Third pass: curiosity, questions about itself, follow-up

Rafa asked for a pupil with its own reasoning and curiosity ("e se a Lua parasse, o que aconteceria?") and for an answer to "O que você ainda não sabe?" other than "Isso eu ainda não sei". The studies the orchestrator read (sources in `docs/sources.md`) point to follow-up "why" and "how" questions about what the tutor just said as the move that most raises knowledge-building.

What changed: after a lesson the pupil's move is most often a "why" or "how" question about the user's last message, with "what if" and "how do these two facts link" in rotation and a guess every few turns. When the answer to its question adds nothing, it asks why once more, never twice in a row. Questions may use a closed list of curiosity words; things and names must still be taught. A question about the pupil itself is a new kind in the note step and is answered in code from its state: an empty notebook says so with the topic the user wrote; otherwise it says how much it noted, its last fact and an open doubt. The fixed lines are the branding drafts, which Rafa has not read yet.

`npm run eval:conversation`, twelve turns, 23 calls:

| Measure | Result |
| --- | --- |
| Confirmations answered "não entendi" | 0 of 3 |
| Lessons answered with a follow-up question about the user's message | 3 of 4 |
| Pupil questions with a thing or a name nobody taught | 0 of 4 |
| Replies that recite a whole fact | 2 of 12 (one is the answer to "o que você já sabe?", which quotes the last fact on purpose; one a guess) |
| Words per reply | 5 to 28 |

Known limitation: a question of the pupil's that the user never answered does not come back later in the conversation. That needs the open questions kept in the record and was left out of this delivery.

## Fourth pass: a confirmation never becomes a fact

In a real lesson the orchestrator ran, "isso mesmo, legal né?" stored a fact nobody taught: the note step's rule 6 ("if the message only confirms the pupil's last question, store what was confirmed") took the pupil's echo "5 dias para passar por todas as fases?!" as the confirmed question. The echo had also cut "29,5" at its decimal comma.

What changed: the note step no longer sees the pupil's lines at all, and its rule 6 now says a confirmation never becomes a fact; a confirmation that settles a pending guess is stored by code, as that guess with its sources. A confirmation is classified as chat. Echoes treat a number with a decimal mark, a thousands mark or a percent sign as one word, both when cut and when checked. The "what is the difference between X and Y" template is used only when the user's message named both things. The answer to "o que você já sabe?" shows the last fact whole.

`npm run eval:conversation`, thirteen turns including that case, 19 calls:

| Measure | Result |
| --- | --- |
| Confirmations answered "não entendi" | 0 of 4 |
| Facts stored from a confirmation | 0 |
| Lessons answered with a follow-up question about the user's message | 4 of 4 |
| Pupil questions with a thing or a name nobody taught | 0 of 4 |
| Replies that recite a whole fact | 2 of 13 (the answer to "o que você já sabe?" and one other) |
| Seconds per model call | median 1.7, max 4.1 |

A lesson turn makes two or three calls in sequence (note, reply, and the judge when a sentence cites a fact), and each needs the one before, so they cannot run in parallel without extra calls.

## Fifth pass: a fallback without templates

Not verified with the real model: the model budget agreed for this delivery was spent, so this pass is checked by unit tests only.

In the same real lesson, the fallback (used when every sentence of a reply is cut) gave "De outra pessoa durante um tempo?! E sem o dinheiro de outra pessoa?": an echo cut from the middle of a clause, then a template question built from a phrase that does not stand alone.

What changed: the echo is the user's last clause whole, and only when it has three to eight words and does not open with a preposition or a conjunction; otherwise there is no echo. The question is one of two fixed lines, "Por que isso acontece?" or "Como isso funciona?". The template questions were removed, so the fallback makes no model call.

Known limitations seen in that lesson and left as they are:

- Asked to explain back, the pupil recited the facts close to word for word. The request reply cites each fact and passes the vocabulary check and the judge, so it is faithful, but it reads as recitation.
- One guess did not reach the number the user had in mind ("1.100"), and that turn took 24 seconds. Guesses come only from combinations of taught facts, and arithmetic is done only on taught numbers.
