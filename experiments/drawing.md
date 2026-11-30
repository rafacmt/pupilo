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
