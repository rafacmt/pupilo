# Announcements

A screen reader reads a change on the screen only when it happens inside a live region. This file says which element is the live region of each screen and which elements never are. It applies WCAG 2.2 success criterion 4.1.3, Status Messages, with the live-region roles of WAI-ARIA 1.2.

## What counts as a live region

An element with `aria-live`, or with the role `log`, `status`, `alert`, `timer` or `marquee`. `log` and `status` are polite, `alert` is assertive. A native `<output>` is a `status`.

## The rules

1. **No live region inside another.** A screen reader may read the inner change twice, or not at all. Every screen is checked for a live region with another live region as an ancestor.
2. **The screen owns its live regions; a component does not.** A component that can render inside another screen's live region never declares one: no `aria-live`, no `role="status"`, `role="alert"` or `role="log"` in `components/exam/`, in cards, in rows or in the pupil. The screen that places it decides what is said, and where.
3. **A dialog is a screen of its own.** It may hold its own live regions while open. They are never inside the screen behind it.
4. **Polite by default.** `role="alert"` is only for an error the user has to act on, and only through the `Notice` primitive. A `Notice` is a sibling of a screen's log, never a child of it.
5. **The region is there before the change.** Render the live element empty on mount and change its text afterwards; a live region that mounts with its text already inside is not read.
6. **Short text, both languages.** An announcement is one sentence, picked with `useText` like any other string, and says the same as the screen. Nothing is read that the screen does not show, apart from a word the screen shows by shape or colour (a "(marcada)" for a ticked box, for example).
7. **The product's rules hold for what is heard.**
   - A fact the user teaches is announced the same way whether it is right or wrong: the receipt line and the note chip the screen shows, nothing more.
   - No announcement holds a correct answer or an exam criterion. A verdict is its word, "Certo" or "Errado".
   - The pupil's words are read as written; an announcement never rephrases them.
8. **The pupil's drawing is never a live region.** Its state is said in text beside it, as [pupil-character.md](../pupil-character.md) requires.

## Screen by screen

| Screen | Its live regions | Never a live region |
| --- | --- | --- |
| The lesson (`Room`) | The conversation, as one element with `role="log"`: every bubble, note chip, finished exam card, examiner's visit and the pupil's thinking trail is announced by being added to it. One visually hidden `role="status"` element beside the log, the announcer, for what happens outside the log: the running exam's question number and verdict, and what the doubt card says after a retry. The greeting while the lesson is empty, which shows only when the log is hidden. The hint line under the composer, which says why dictation stopped. A `Notice` after the log when a turn fails. | `ExamCard`, `QuestionCard`, `DoubtCard`, `StepTrail`, `MissionCard`, `TeachWays`, `SettingsCard`, the live pupil. |
| The pupil's bar (`PupilFrame`) | `AchievementMoment`, `role="status"`, outside the lesson's log. | The level mark, the notebook button and its count. |
| The notebook panel (`Notebook`) | Its error line for a failed rewrite of the first message. The map's caption, which writes the selected entry. | The tabs, the lists of facts, guesses, sources and exams. |
| The source search (`SourceSearch`) | The results container, polite and `aria-busy` while it searches. | Each result card and its "+ Guardar". |
| The drawing sheet (`Drawing`) | Its one status line. | The canvas. |
| The create dialog (`CreatePupil`) and the first run (`FirstRun`) | The pupil's bubble. The topic hint under the topic field. A refused topic and a failed note, each a `Notice`. | The swatches, the chips, the progress bar. |
| The demo (`Tour`) | The caption, which is also the dialog's description. | The scene, which is `aria-hidden` and `inert`. |
| Ajustes and Progresso | The result line of an import or an export, and the confirmation of "Apagar tudo". | The medals, badges, bars and tiles. |
| The class exam (`ClassExam`, `ClassJoin`) | A failed seal and a refused topic, each a `Notice`. The "copy the link by hand" line. | The link field. |
| The shelf, the landing page, the missing page | None. Nothing on them changes by itself. | |

## Today, not yet conforming

Read in the code of this repository before the planned migration; each item is a task, not an exception.

- The lesson's conversation is a `div` with `aria-live="polite"`, not a `role="log"`, and it holds other live regions: the busy trail inside a `role="status"` with `StepTrail`'s own `aria-live` list, the failed-turn notice with `role="alert"`, `QuestionCard`'s footer with `aria-live` on an examiner's visit, and `ExamCard`'s hidden `aria-live` line on a finished exam.
- `DoubtCard`'s footer and `ExamCard`'s hidden line declare `aria-live` themselves; under rule 2 the lesson's announcer says those.
- The confirmation of "Apagar tudo" is a `role="alert"` though it asks a question rather than reports an error.
