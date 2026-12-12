# The exam and the demo

Front 2E. Folders: `components/exam/`, `components/tour/`. How the lesson places these components is in [lesson.md](lesson.md).

| Component | What it is | Variants and states |
| --- | --- | --- |
| Exam | Six progress steps, a verdict, the score. | Step: pending, now, right, wrong. Verdict: right, wrong. |

## The exam in the conversation

The exam runs in the classroom as one card, `ExamCard`, a stepper: the user watches the pupil read each question, look through its notebook and answer, one question at a time. While the exam runs the card takes the conversation's place and scrolls inside, with its step marks fixed at its top; after it ends, the conversation has one line where it started and the card, now on its result, where it ended. The components are in `components/exam/`, each with its own CSS module. They fetch nothing; `ExamCard` keeps only which page is shown.

One rule comes from the product and the components do not enforce it, so the caller must: the alternatives of a question are facts from the user's own notebook, plus "Não sei". They are never answers written by the application.

| Component | What it is | Props | States |
| --- | --- | --- | --- |
| `ExamCard` | A whole exam. At the top, six step marks, 44px targets: waiting (a faint dot), current (an ink ring), "Certo" (filled in the pupil's colour) and "Errado" (a 1.5px dashed `--disabled` outline); beside them the examiner's name, and after the exam a quiet "Resultado" that leads back to the result. Below, one page: while the pupil works, the question and its trail ("Procurando no caderno"), with a `--subtle` bar in place of the name and two in place of the question until they arrive, so the page keeps its shape; then the facts offered with the ones it checked, its answer and the verdict pill. After each verdict the next question comes by itself, 1.6 s later. A step mark or the arrow keys show an earlier page, which changes nothing; the result shows as soon as the exam ends. The last page is the result, one compact summary with 20px on every side and no step row: the star at 40px; beside it the score at `--text-lg` with tabular figures, one muted line ("Você disse 3." when the user guessed, else "Rodada 1 · {topic}"), and six 12px marks 12px apart, filled in the pupil's colour or dashed, each a button (24px wide, with a 44px vertical hit area) that opens its question; at the right a quiet "Ver perguntas" with a chevron, a full-width row under the summary below 900px. Then the pupil's closing words, the doubts of this exam open, each with "Explicar", and when expanded the six questions under a hairline. | `pupilName`, `total`, `pages`, `result?`, `doubts?`, `docked?`, `onExplain(question)` | Running (docked), stepped back, result. |
| `QuestionCard` | One question on its own, for a question asked outside an exam: an examiner's visit or a doubt asked again. Its body, `QuestionBody`, is the same page `ExamCard` shows. | `step`, `total`, `examiner`, `tone`, `question`, `alternatives` (`{ fact, text }[]`, up to four), `scanning?`, `marked?`, `answer?`, `verdict?` (`'right'`, `'wrong'`, `'learned'`) | Reading, scanning, marked, answered, graded. |
| `DoubtCard` | A failed question held above the composer until the user deals with it, at most 40% of the screen tall, scrolling inside, so the conversation above it stays visible. Its actions are alike, none pre-selected: each takes `--hover` only under the pointer or with the keyboard focus. Under the question, what the pupil answered when it used a fact, then which facts it used, by number and text ("Eu usei o fato 3 para responder: “…”"), or "Não achei nenhum fato do caderno para essa." (`usedFacts` in `lib/doubts.ts`). The same words for every wrong answer, whatever the fact says. When the doubts came from an exam on an earlier day, the first card opens with the pupil's line "Voltei com {n} dúvidas da prova de {dia}." (`returningLine`). | `step`, `total`, `examiner`, `tone`, `question`, `answer?`, `actions` (`{ label, onSelect }[]`), `noted?`, `onRetry?`, `collapsed?`, `onToggle`, `onClose` | Open with numbered actions whose shortcuts work only while focus is inside the card, noted (`noted` is the number of the fact just taught), collapsed. |
| `StepTrail` | What the pupil is doing while it thinks, one step per line, shown only while it works; a finished reply keeps no steps line (Vini's #41). | `steps` (`{ label, state }[]`) | Step: done, active, pending. |

Notes:

- "Não sei" is always the last row of a question, at index `alternatives.length`. `scanning` and `marked` use that index for it.
- The number at the right of a row is the fact's number in the notebook, not its position in the card.
- `tone` is 1, 2 or 3: the examiner's position in `EXAMINERS`.
- A question never shows the right answer. Its footer holds what the pupil said and the verdict pill: "Certo" in the pupil's colour, "Errado" in a dashed `--disabled` outline, always with its word; no green and no red.
- The result shows questions only. It has no answers and no criteria.
- The counter in the corner (`2/6`) takes the pupil's colour. Outside a `data-pupil` scope it is ink.

- A marked row is shown three ways: the pupil's tint, a filled box with a check, and the text "(marcada)" for screen readers.
- The footer of a card is one step darker than the card (`--subtle`), with no line between them.
- `DoubtCard` shows a number beside each action. It does not listen for keys. Folding animates the body and actions together. Hidden actions are inert. Reduced motion skips the transition.

Controls: the labelled actions ("Resultado", "Ver perguntas", "Explicar", "Perguntar de novo") are `Button` ([primitives.md](../primitives.md)). The step marks, the result marks, the rows of the question list and `DoubtCard`'s numbered actions are drawn by their own modules and stay `<button>`; `DoubtCard`'s fold and close icons stay `<button>` too: they carry none of the global `icon`, `round` or `close` classes, and `IconButton` always adds one, which would change how they look.

Announcements: none of these components is a live region, and none holds one: no `aria-live`, no `role="status"`, `"alert"` or `"log"` (rule 2 of [announcements.md](../announcements.md), WCAG 4.1.3). Inside the lesson's conversation they are read by being added to it. What the running exam and the doubt card say outside the conversation is the lesson's announcer's to say ([lesson.md](lesson.md)). `components/exam/live.test.ts` renders each card in its states and fails on a live region.

Motion: the scanning highlight and the check change over `--duration-fast`. The dot of the active step fades in a 1.2 second loop. With `prefers-reduced-motion` the loop stops and the check appears without scaling.

## The demo

`Tour` (`components/tour/`) is a short demo that plays by itself as a full-screen dialog. "Ver a demonstração" on "Como funciona" (`/about`) opens it, and its "Começar" leads to the shelf. It does not open on its own.

It is five scenes of one scripted lesson about the Moon, about 40 seconds in all, each with one caption line under it: the user types a message and sends it; the receipt "Anotado no caderno · fato 1, fato 2" appears, both facts fly into the notebook card and the pupil hops; the pupil asks a question and makes a guess from facts 1 and 2; Seu Porquê asks an exam question, the pupil checks fact 2, gets "Certo" and the round ends with the star and "4 de 6"; a doubt card comes back saying it found no fact for the question, the user explains, and the fact is noted. The scenes use the app's own pieces: `DrawnPupil` with its reactions, `Pill` for the receipt, `QuestionCard` and `DoubtCard`, and the lesson's bubbles. The scene is decorative (`aria-hidden` and `inert`); the caption is the dialog's description and is read when it changes.

The script, in Portuguese and English, is `components/tour/script.ts`, written by the team, with no route call. The pupil's lines are the app's fixed lines (`NOTED`, and `usedFacts` for the doubt) or taught words only, and `script.test.ts` runs the word check over them. The exam shows the pupil's checked fact and its verdict, never an answer key or a criterion.

Controls: "Pausar"/"Continuar" and "Pular" at the top, then the step name, the caption, "Anterior", one dot per scene (the current one fills over its length) and "Próximo", which becomes "Começar" on the last scene. It advances by itself and pauses while the pointer is over the scene, while a control has keyboard focus, or after "Pausar". Esc skips, the arrow keys change scene, and Tab stays inside the dialog. The labelled controls and `WatchTour`'s "Ver a demonstração" are `Button`; the scene dots are drawn by the module and stay `<button>`. The demo is the `Dialog` primitive opened with `showModal()`: the browser keeps focus inside, makes the page inert, closes it on Esc and, when "Pular" or Esc closes it, returns focus to "Ver a demonstração" (APG "Dialog (Modal)", WCAG 2.1.2, 2.4.3); its title names it (4.1.2). Its module removes the native dialog's size limits, margin and shadow so it still covers the screen, and its opaque background hides the backdrop. With reduced motion every scene is shown as its last frame, nothing moves and nothing advances by itself. Under 760px the pupil and the notebook card sit in one row above the conversation, the title hides, the notebook shows its last two rows, and so that nothing is cut off the exam scene hides the field and the notebook rows, and the last scene the field, the receipt and the pupil's last line once the explanation is sent, since the doubt card already says the fact was noted.
