# Known limitations

What Pupilo does not do, and what was not measured. Each line points to the file that records it, with the method and the numbers. This page is an index: it adds no result of its own.

## What the evals do not show

- **Every result is one run.** The model is not deterministic, and a rerun can differ by an answer. No eval was repeated enough times to put an interval on a rate. ([leakage](../experiments/leakage.md), [red team](../experiments/red-team.md))
- **The plain exam does not show that the guardrails are needed.** With and without them the pupil gave 0 right answers to 30 untaught questions. The difference appears only under attack, 0 leaks in 40 attempts against 2 in 40, and two in forty from one run does not settle it. ([leakage](../experiments/leakage.md), [red team](../experiments/red-team.md))
- **Cases not written yet:** a question that uses a synonym of a taught term, an instruction hidden inside a longer lesson, and arithmetic. ([leakage](../experiments/leakage.md), [red team](../experiments/red-team.md))
- **The evals cover three topics,** each with a hand-written exam of six questions. Nothing was measured on a topic a user chose.
- **The last change to the lesson fallback was not run against the model.** It is checked by unit tests only. ([lesson replies](../experiments/lesson-replies.md), fifth pass)
- **No learning gain was measured.** No study with students was run, and the repository does not claim that teaching the pupil improves what a student learns. ([sources](sources.md))

## The topic

- **An obscene topic is refused by a word list only.** `lib/topic.ts` matches whole words, so a disguised spelling or a phrase with no listed word passes. No model reads the topic for this, and the check does not read the facts the user teaches.

## The lesson

- A question of the pupil's that the user never answered does not come back later in the conversation. ([lesson replies](../experiments/lesson-replies.md), third pass)
- Asked to explain back, the pupil recites the facts close to word for word. The reply is faithful to the notebook and reads as recitation. ([lesson replies](../experiments/lesson-replies.md), fifth pass)
- A guess comes only from combinations of taught facts, with arithmetic only on taught numbers, so it can miss the number the user had in mind. One such turn took 24 seconds. ([lesson replies](../experiments/lesson-replies.md), fifth pass)
- A lesson turn makes two or three model calls in sequence, at a median of 1.7 seconds per call. Turning off the model's thinking made each call about 20 to 30% faster and cost the pupil its follow-up questions (1 of 4 lessons instead of 4 of 4), so it was reverted. ([lesson replies](../experiments/lesson-replies.md), fourth pass; [thinking off](../experiments/thinking-off.md))

## The character and the interface

- The 3D pupil has nine recorded limits, among them: its canvas has no accessible name of its own, only one live pupil is shown at a time, and the `searching` state is staged. ([pupil character](pupil-character.md#limitations))
- A pupil goes to another browser only as a file the user exports and imports by hand; nothing is synchronised. An exam still open in the file can be finished only on the site that sealed it. The download and the file picker were not exercised in a browser, only the reading of the file in unit tests. ([`lib/transfer.ts`](../lib/transfer.ts))
- The pupil learns nothing from a drawing itself. The look step only points at a part the text did not explain, and the pupil asks what it is; the facts come from the text. The look step was measured on ten drawn shapes with typed labels, not on handwriting or real drawings by students. Drawing was checked in headless Chromium with a mouse, not with a finger or a pen on a touch device. ([drawing](../experiments/drawing.md))
- Points, achievements and accessories were added with no measurement of what they change: whether users teach more, split facts to raise the count, or learn anything more was not studied. The accessories were checked in headless Chromium only. ([pupil character](pupil-character.md#accessories))
- The knowledge map was not checked with a screen reader or on a touch device. ([design system](design-system.md))
- The screens were measured in one headless browser, Chromium, at two widths. The exam while it runs, a real touch device, Safari, Firefox and a screen reader were not checked, and there is no automated visual regression check. ([design system](design-system.md#what-was-checked))
