# Lesson continuity and the drawing reference

Seven conversations from the baseline were replayed with identical teacher messages. The first implementation completed all 40 turns. The baseline completed 39 and returned an application error on the other turn, including on retry. In both versions, the next teacher message proceeded from the latest completed state. After the full replay exposed one repeated question and fewer useful hypotheticals, the affected turns were tested again on the refined implementation. [Baseline report](lesson-conversation-study.md) · [Original transcript](lesson-conversation-transcripts.jsonl) · [Release transcript and focused reruns](lesson-continuity-transcripts.jsonl)

## What changed for the teacher

| Behavior | Before | After |
| --- | --- | --- |
| Answering Stuart in the globalization lesson | Three questions asked again for the cause across G.3–G.4 and G2.3–G2.4. The first G.4 reply also asked for confirmation of the fact just taught. | One causal question remained in the full replay. After the refinement, all four matched replies closed with an acknowledgement. Both preceding hypothetical questions still explored what would change if the child learned only Portuguese. |
| Keeping the reason and the example | Neither globalization notebook kept the detail that translation takes more time. On G.6 the pupil said it did not know what took longer. | Both notebooks in the full replay kept the translation cost and the untranslated-film example. G.6 answered “Traduzir consome mais tempo.” The two notebooks in the focused reruns also kept both details. |
| “O que você entendeu?” | A count, a quote of the last note and “O que vem depois?” | G2.5 used an example from the lesson. In the focused rerun it explained access to untranslated films, articles and posts using a cited note. G.5, which explicitly requested only films, answered in one sentence about films. |
| Teacher repeats a known fact about the jug | The pupil correctly answered where water came out, said “Hmm, não entendi” when the teacher restated it, then answered correctly again. | It acknowledged the restatement, added zero facts and still retrieved the answer. |
| “Não sei. Vamos falar das cartas.” | The turn failed twice. | “Tudo bem.” The following message about the card was recorded and the lesson continued. |
| Reasoning, corrections and neutrality | The first card-value deduction missed. Corrected ribbon location and appropriate abstention worked. The false Moon claim stayed as taught. | Both card questions produced three tokens from the taught rules. The corrected ribbon location, missing-author abstention and false-fact behavior held. One paired run cannot establish a deduction or neutrality rate. |

The note step keeps the teacher's words as its source. The lesson writer receives the previous pupil turn only as dialogue context. It may stop after the receipt if the teacher supplied the answer. A newly noted causal continuation beginning with “Isso, porque…” or “Yes, because…” can close before another question is generated. Questions, requests, corrections, guess settlements and open exam doubts keep their own paths. Rejected generated questions still use the fixed fallback. In the focused controls the game, ribbon and jug each received a generic fallback question. This remains a limitation of the interaction.

## The same three live drawing cases

| Input | Before | After |
| --- | --- | --- |
| English freehand Moon sketch and its original caption | No crop. “I don't know that yet. Can you explain it to me?” | No crop. The caption went to teach-back and the pupil described the teacher's shade and visible-part explanation in two cited lines. It offered no verdict on the explanation. |
| Circle and square, “The circle is the Moon.” | A crop containing the square. | A crop containing the square. The normalized padded box was approximately (0.543, 0.260, 0.414, 0.509). |
| Same drawing, both shapes named | No crop. | No crop. |

The freehand case used the same cropped screenshot, one reconstructed prior fact, previous pupil line, English locale and open exam doubt as the baseline. The original account or notebook was unavailable. Each drawing was tested once per comparison. [Drawing baseline](drawing.md#english-drawing-lesson-and-follow-up)

## Drawing interactions in the browser

We repeated the English headless Chrome flow against a production build. The page, canvas, browser storage and outgoing request bodies were real. The turn responses, including the selected box and an intentional failed send, were fixtures.

| Action | Before | After |
| --- | --- | --- |
| Paste a 145-character caption, then rewrite it | The original remained visible in the chat, but neither turn sent the image to vision. | The rewrite sent the identical image once, including after reloading or pasting a second caption. Explicit removal also survived reload. |
| Answer “What is this here?” | Only the generic question reached the next request. | The selected crop carries the original message index and box. Its answer links to the crop, and the crop links to the highlighted original. Both survived reload. Dismissing the selection prevented an unrelated message from carrying the reference. |
| Reopen and edit a retained sketch | The original study did not exercise this path. The first implementation opened a blank sheet after reload. | The editor reopened with the original ink. Adding a rectangle retained the earlier diagonal. Cancelling kept the previous attachment intact. |
| Failed send, retry, reload, and drawing without a caption | The failed send restored the caption and image. Original and crop survived reload. An image alone stayed in the composer. | All three behaviors were preserved. |

The final production build passed 18 browser checks with 13 intercepted turn requests and zero page errors. A one-word reply, “Box.”, stayed linked to its crop after reload even when the fixture added zero facts.

The stored region identifies what the pupil pointed at. Only teacher text enters the note step. Older pupil files remain readable, and the new drawing links round-trip through export/import. A restored image after a reload provides the background for new strokes. The original strokes from the previous page visit are no longer individually undoable.

## Method and limits

The text runs invoked the same local notes and turn routes, with fresh notebooks, the curious temperament and typed teacher messages. Each run carried its own pupil replies, guesses, notebook and turn count forward, including the new room behavior of sending both receipt and question. The teacher scripts stayed fixed even when a new pupil reply would have led a human teacher to say something different.

The full feature replay used 88 model requests for the seven conversations and six for the three drawing cases. The focused runs restarted at the saved onboarding state for each of the seven lessons and repeated their second turn. Both globalization lessons were then continued to check closure and teach-back. The release transcript distinguishes the full replay from these later observations. The 120 model requests all received HTTP 200. The extra attempt to repeat G.6 on the final notebook reached the local budget guard before a pupil response. The G.6 answer reported above came from the completed full replay.

The release evidence measures observed replies and drawing continuity. It does not establish learning gains, model reliability across students, English exam behavior or performance on other handwritten diagrams. The existing ten-diagram benchmark is documented separately. The drawing cases rerun here are the three from the screenshot investigation.

TypeScript, Biome, all 449 unit tests in 52 files, and the production build passed in the isolated worktree. The build emitted the existing localhost metadata-base warning.
