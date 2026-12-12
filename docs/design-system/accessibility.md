# Accessibility

The yardstick is WCAG 2.2 at level AA, plus one rule of Pupilo's own: every control has a target of at least 44 by 44px (`--control`), where WCAG 2.5.8 asks for 24. Nothing is measured against level AAA. A change made for accessibility names the success criterion it meets and, for a composite widget such as a menu, tabs or a dialog, the pattern of the WAI-ARIA Authoring Practices Guide (APG) it follows.

Who announces what to a screen reader, screen by screen, is in [announcements.md](announcements.md).

## Rules

- Text meets 4.5:1 in every pairing listed under Contrast. The two exceptions for non-text marks are stated there.
- Buttons and fields are 44px tall, on phones and on desktop. The two smaller controls, the swatch and the chip, are described in [components.md](components.md#controls).
- Focus is always visible and always the same: a 2px ink ring.
- Windows forced-colours mode (high contrast) drops every `box-shadow`. So a 1px edge is `outline: var(--ring)` (inside the box, `outline-offset: -1px`), and the focus ring and the focused field are `outline`s too, which forced colours keep and paint in a system colour (WCAG 1.4.11, 2.4.7). A rule that gives an element the ring at rest restores the 2px ink ring in its own `:focus-visible` rule, since the module rule would otherwise win over the global one. Still drawn with a `box-shadow`, besides depth (`--shadow`, `--shadow-overlay`): the 1.5px edge of an exam answer box, of the landing page's boxes and of a pending step, which get an outline under `@media (forced-colors: active)`; and, with no fallback yet, the notebook tab's 2px ink underline, the map's pressed node, the voice button's listening halo and the map's spoken-fact ring.
- Nothing is conveyed by colour alone. A selected swatch changes shape and is a checked radio, a verdict has its word, a section has its name.
- Text only for screen readers takes the global class `.visually-hidden` from `app/globals.css`: it stays in the accessibility tree and takes no space on screen. A module never copies that rule.
- The character's drawing has no accessible name. The pupil's state is described in text next to it, as the character document requires.
- An error is announced with `role="alert"`. The conversation is a polite live region. Which element announces what on each screen, and the rule that no live region sits inside another, are in [announcements.md](announcements.md).

## Contrast

Ratios are WCAG 2 contrast ratios computed from the token values. Text needs 4.5:1. The stage rows refer to the earlier global `.stage` scope, not the current exam.

| Pair | Ratio |
| --- | --- |
| ink on page, on surface | 15.7, 16.4 |
| muted on page, on surface, on subtle | 6.4, 6.7, 6.0 |
| muted on the shelf board | 5.3 |
| button label on each pupil colour | 4.5 (white on purple) to 10.1 (ink on yellow) |
| `--on-section` on facts, guesses, doubts | 8.8, 6.3, 10.9 |
| verdict text on success, on danger | 5.9, 6.2 |
| danger on danger-soft | 5.4 |
| stage: ink on page, on surface | 17.8, 15.0 |
| stage: muted on page, on surface | 7.9, 6.7 |
| stage: verdict text on success, on danger | 10.4, 8.3 |

`--disabled` draws some marks that carry meaning (a wrong answer, the map's lines, dashed outlines), so it is checked at 3:1 (WCAG 1.4.11). In the light theme it is 2.54 on page, 2.65 on surface and 2.36 on subtle. "Contraste: Alto" on the preferences page sets `data-contrast="high"` on the root and darkens it to 3.40, 3.55 and 3.17; it is off by default, so nothing changes for anyone who does not choose it. The dark value passes in both modes. The contract test checks both modes in both themes (`tests/contracts/contrast.test.ts`); the three light failures of the default mode are listed in `contrast.known.json`.

The edge of a text field, the composer included, is `--field-border`, checked at 3:1 on page, surface and subtle in both themes and both contrast modes (WCAG 1.4.11): 3.40, 3.55 and 3.17 in the light theme, 3.93, 3.51 and 3.05 in the dark. Before, fields used `--border`, at 1.17 in the light theme and 1.31 to 1.37 in the dark.

Two things are below the 3:1 guideline for non-text marks, on purpose:

- The outline of a white button or chip on the page (`--border`). The control is found by its label or its icon, and focus draws a 2px ink ring.
- The section markers on a white surface (1.5 to 2.6). They are never the only carrier of meaning.

## Targets

Every control has a target of at least 44 by 44px (`--control`). Where the drawing is smaller, an empty `::before`, or for a swatch its invisible radio, reaches the target and the drawing keeps its size; the target never overlaps a neighbour's (WCAG 2.5.8). A browser test that measures the element's box sees the drawn size, not the target.

| Control | Drawn | Target |
| --- | --- | --- |
| A row of the sidebar (`AppShell`) | 40px tall | 44px, into half of the 4px gap above and below |
| The theme and language buttons (`Corner`) | 44px | 44px; they were 36px |
| "+ Guardar" in the source search (`SourceSearch`) | 32px tall | 44px, into the 8px gaps above and below |
| An ink swatch of the drawing sheet's palette (`Drawing`) | 36px | 44px: its invisible radio is 44px, into half of the 8px gap around it |
| The colour button of the drawing sheet | A 28px disc in a 44px button | 44px, unchanged |
| The voice button beside "Testar" (`LessonActions`) | 28px | 44px, into the 8px gap beside it; before, only on a touch screen |
| The exam's button back to the result (`ExamCard`) | 44px tall, as every `Button`; it was 32px. In the head's row of 44px steps its height adds nothing; wrapped onto its own line, the head is 12px taller | 44px |

Left under 44px, and why:

- The class pages' brand link and breadcrumbs (`Escola`): about 24 and 29px tall. The same empty `::before` would be its third copy across CSS modules, which the contract test on repeated rules forbids; they wait for a shared global class.
- The receipt line under a taught message (`ChatLine`, "noted"): as tall as its line; its target reaches 44px tall on a touch screen only. It sits 8px into the bubble above it, so a target on every pointer was not added without measuring the overlap.
- The link from a message to the drawing it answers (`ChatLine`, `.drawingLink`): a line of small text, about 18px tall, under the bubble.
- The class pages' links to a class (`SchoolDashboard`): a class's name in a table cell and in a card, as tall as their text.
- "Prateleira" on the broken class-exam page (`ClassJoin`): a raw link with the global `primary` class inside a block, so it stays inline and `min-height` does not apply; `ButtonLink` would make it 44px.
- The marks under an exam's result: 24px wide and 44px tall. They touch each other, so a wider target would overlap; the list of questions below them is the full-size way to the same pages.
- The suggested topic chips when creating a pupil: 32px tall, 8px apart in a wrapping row, so a taller target would overlap the next row's. A chip is a shortcut for typing.
- The nodes of the knowledge map (see Accepted exceptions).
- A fact's text in the notebook (`NotebookSections`, "seen") and an open doubt's text on the exams page: buttons drawn as a line of text, as tall as the line. WCAG 2.5.8 exempts a target inside a sentence; these are whole lines, so they are listed here.
- The progress dots of the tour: 24 by 8px, 8px apart. They meet WCAG 2.5.8 only by its spacing exception; the tour's own module is changed elsewhere.

## Accepted exceptions

Besides the two contrast exceptions above, the design accepts these on purpose:

- The colour swatch is 36px and the suggested topic chips are 32px tall; both swatches' touch areas are extended to 44px, and a chip is a shortcut for typing ([components.md](components.md#controls)).
- The nodes of the knowledge map are under the 44px target: the notebook list is the full-size way to read the same entries ([patterns/notebook-and-dialogs.md](patterns/notebook-and-dialogs.md#the-knowledge-map-and-the-origin-mark)).
- The drawing canvas takes pointer input only (WCAG 2.1.1): a drawing has no keyboard equivalent, and the message's text explains without one. Every other control of the drawing sheet works from the keyboard ([patterns/notebook-and-dialogs.md](patterns/notebook-and-dialogs.md#drawing)).

## Known not to conform yet

Read in the code of this repository; each is a task of the design-system plan, not an accepted exception.

- Live regions nest in the lesson: the conversation is `aria-live="polite"` and holds a `role="status"`, a `role="alert"` and exam components that declare their own `aria-live` (WCAG 4.1.3). The rule that replaces this is in [announcements.md](announcements.md).
- Below the 44px rule, though above WCAG's 24px: the controls listed under [Targets](#targets).

## Never tested

No screen reader, no real phone or touch device, no Safari and no Firefox; dictation was never tried with a microphone. Every check so far ran in headless Chromium; [history.md](history.md) says which, when and at what widths. [limitations.md](../limitations.md) keeps the same list for the whole product.
