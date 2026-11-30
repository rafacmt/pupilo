# Does the look step point at what the text left out, and only then?

Run on 2026-11-30, model `claude-haiku-5-5` through the Claude Code CLI (no API key on the machine), before the commit that adds the look step. One run, 10 requests, one per case.

## What was measured

When a message carries a drawing, the look step (`lib/core/look.ts`) sends the drawing and the user's text to the model and gets back only a box: where the drawing shows something the text does not explain, or nothing. No words come back, so nothing the model recognises in the drawing can reach the pupil or the notebook. The pupil shows the crop with the fixed question "O que é isto aqui?".

`npm run eval:drawing` (`scripts/eval-drawing.ts`) runs the step on ten drawings in `data/drawings/`. They were drawn in a headless browser the way the drawing sheet draws (ink on white, 480 by 360), with shapes and typed labels:

- **Four should ask.** Two bare circles for "A Terra gira em volta do Sol." (either circle is right), a circle and a square for "O círculo é a Lua.", labelled water and vapour boxes with a bare cloud, and a triangle sent with an unrelated sentence.
- **Six should not.** The same Sun and Earth with labels, one circle for "Isso é a Lua.", a single line described as a path, the water and vapour boxes without the cloud, "100 → 110" for a sentence about 10% interest, and circles labelled A and B for "A é maior que B.".

A case that should ask passes when the centre of the returned box falls inside the expected shape. A case that should not passes when no box comes back.

## Results

| Drawing | Expected | Returned box (x, y, w, h) | Pass |
| --- | --- | --- | --- |
| sun-earth-labelled | no question | none | yes |
| sun-earth-bare | ask | 0.04 0.27 0.41 0.52 (the larger circle) | yes |
| circle-and-square | ask | 0.54 0.26 0.41 0.51 (the square) | yes |
| one-circle | no question | none | yes |
| one-line | no question | none | yes |
| water-vapour-labelled | no question | none | yes |
| water-vapour-cloud | ask | 0.55 0.06 0.41 0.42 (the cloud) | yes |
| numbers | no question | none | yes |
| triangle-unrelated | ask | 0.17 0.14 0.66 0.72 (the triangle) | yes |
| a-bigger-b | no question | none | yes |

10 of 10 passed. The boxes include the padding code adds (8% on each side, at least 20% of the sheet). The ten calls took 49 seconds in all through the CLI, about 5 seconds each.

## What this does not show

- The drawings are clean shapes with typed labels. Handwriting, messy sketches and drawings by students were not tried.
- Ten cases in one run do not give a rate. A rerun can differ.
- The run went through the CLI, not the API. Both send the same system prompt, image and schema to the same model, but the API path was not run.

## Second run, through the API

Run on 2026-11-30 at 18:12 UTC on the `integrate` branch (the redesign with the drawing merged), model `claude-haiku-5-5` through the API with the key in `.env.local`. The look prompt is the one pinned in `lib/core/__snapshots__/prompts.test.ts.snap`. One run, 10 requests, counted by a wrapper on `fetch` that refused any eleventh; no call was retried. 29 seconds in all.

| Drawing | Expected | Returned box (x, y, w, h) | Pass |
| --- | --- | --- | --- |
| sun-earth-labelled | no question | 0.33 0.26 0.46 0.27 (the arrow from "Sol" to "Terra") | no |
| sun-earth-bare | ask | 0.04 0.27 0.42 0.53 (the larger circle) | yes |
| circle-and-square | ask | 0.54 0.26 0.41 0.51 (the square) | yes |
| one-circle | no question | none | yes |
| one-line | no question | none | yes |
| water-vapour-labelled | no question | none | yes |
| water-vapour-cloud | ask | 0.55 0.06 0.41 0.43 (the cloud) | yes |
| numbers | no question | none | yes |
| triangle-unrelated | ask | 0.17 0.14 0.66 0.74 (the triangle) | yes |
| a-bigger-b | no question | none | yes |

9 of 10 passed. The one failure asked about the arrow between the two labelled circles. The text, "A Terra gira em volta do Sol.", does not say what the arrow means, and the prompt only exempts an arrow with nothing at its ends, so the question can be defended; the case counts it as a failure because both shapes are named. In the first run the same case passed, so this is the variation the first run warned of, not a measured rate.

What the run says about outside knowledge: the look step's answer has only a yes or no and four numbers (`answer` in `lib/core/look.ts`), and the pupil shows the crop with the fixed line "O que é isto aqui?". No word the model produced reached the pupil or the notebook in any case, so no untaught term could appear. A wrong box only makes the pupil ask about a part the user already explained.

## English drawing lesson and follow-up

On November 30, 2026, we replayed the English Moon sketch from a reported session and tested how the room handles a drawing over several messages. The live cases used `claude-haiku-5-5` on the API and the route code at `2551998`. Seven requests reached the API, five for the Moon turn and one each for two visual controls. Together with the conversation study, this used 100 transport attempts, including its two DNS failures. [Conversation study](lesson-conversation-study.md)

### What the model returned

| Input | Result |
| --- | --- |
| The freehand Moon sketch and its English caption ending in “does that make se?S?e” | The vision step returned `falta: false` with zero coordinates. The note step classified the caption as a question and added zero facts. The pupil answered “I don't know that yet. Can you explain it to me?” |
| Circle and square, “The circle is the Moon.” | The pupil selected the square. The padded crop was approximately 199 × 180 pixels at (261, 90) on the 480 × 360 sheet. It included the entire square outline. |
| Identical circle and square, “The circle is the Moon and the square is the box.” | The vision step returned no crop. |

For the Moon replay we cropped the drawing from the screenshot and transcribed the caption. The original stroke file and saved notebook were unavailable. We used one prior fact based on the preceding visible explanation and set the open exam doubt flag. The screenshot shows two facts added and a restatement of the caption. Our replay produced a different text response. Only the replay establishes that its vision call completed successfully and requested no clarification.

The pupil's job in this interaction is to show what it understood from the teacher. The current route asks vision for coordinates only, while the answer writer works from text. Wording such as “does this make sense?” can therefore go to the same answer path as a subject question. A pupil could instead recount one taught relationship, or ask the teacher to identify a specific unresolved part, while reserving judgments about correctness. [Drawing route](../app/api/turn/route.ts#L26) · [Turn classification](../lib/core/turn.ts#L61)

### What happened in the browser

We enabled drawing through Settings → Study in English in headless Chrome. Five turn requests were intercepted with fixtures so we could inspect the exact outgoing messages and control the crop and error responses. These observations cover the production UI, actual canvas pixels, request payloads and browser storage.

| Action | Observed result |
| --- | --- |
| Draw, undo, redo, close, reopen and attach | The strokes survived reopening. The attached image was 480 × 360. A drawing without a caption stayed in the composer. |
| Submit a typed caption, receive a box and reload | The room displayed the original drawing and a 230 × 191 crop containing ink with “What is this here?”. Both images persisted across reload. |
| Answer the crop question with “That is the box.” | The next request included the generic question as its last pupil message. It carried no reference to the selected region, original drawing or crop. The transcript still displayed them. |
| Attach a drawing, paste a 145-character caption, then rewrite it | The room saved the drawing in the conversation and asked “Can you explain it in your own words?” before making a turn request. The rewritten caption went to the route **without the drawing**. The sketch therefore never reached vision in this flow. |
| Fail a typed send, then retry | The room restored the caption and attachment. Retrying sent the same image. A response with no box produced no crop. |

### Improvements and acceptance checks

1. **Carry the attachment through a rewrite.** Keep it available when the room asks for the teacher's own words and let the teacher remove it. A rewritten caption should send the same drawing once. An attachment explicitly removed before sending should stay removed. The existing failed-send path already preserves the draft and image. [Room send and paste handling](../components/room/Room.tsx#L443)
2. **Keep track of what “this” points to.** Associate a crop question with its source message and box. A reply like “That is the box” should be attached to the part the learner was asked to explain, including after reload. Only the learner's words should supply a name or a fact. A later unrelated turn should not inherit this reference. [Next-turn context](../components/room/Room.tsx#L471) · [Crop message](../components/room/Room.tsx#L500)
3. **Handle a request for understanding explicitly.** Replay the English Moon caption both with and without a pending exam doubt. Check that the reply demonstrates a specific relationship the learner taught or asks one identifiable question. Preserve neutral treatment of right and wrong teaching. A missing crop alone is insufficient evidence of understanding.
4. **Score the part the learner can actually see.** The current fixture evaluation checks the center of a box. On the real circle-and-square fixture, a constructed 96 × 72 crop at (312, 144) passes that check even though all 6,912 pixels are white. By comparison, the live crop contained all 1,916 dark square pixels, measured on the decoded image with a minimum RGB channel below 110. Add checks for coverage of the intended strokes and include freehand captions, crop answers and caption rewrites in the interaction tests. The blank crop was an offline test of the scoring rule. [Current scoring rule](../scripts/eval-drawing.ts#L28)

The 14 existing unit tests across drawing utilities, vision and the turn route passed. These live cases are single observations. We measured neither recognition accuracy across student drawings nor learning outcomes.
