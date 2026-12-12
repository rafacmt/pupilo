# Design system

Pupilo's interface is built from one file of design tokens and a small set of components. This document lists them, gives the rule for using each, and records what was measured and what was left out.

The tokens are in [`app/tokens.css`](../../app/tokens.css), which `app/globals.css` imports once. The screens this system serves are the ones in [`prototypes/pupil-flow`](../../prototypes/pupil-flow). The character is not part of this system: [pupil-character.md](../pupil-character.md) is its contract and wins wherever the two meet.

This folder replaces the single `docs/design-system.md`. Each file covers one subject and stays under 16,000 characters, so it can be read in one pass; `docs.test.ts` checks that, and that every path and token cited here exists.

## Status

The structure, the names and the rules are settled. Two groups of values are provisional until the brand is defined: every colour value, and the type family, which is the system font stack for now. Changing them means editing `app/tokens.css` only.

The application's screens are in `components/`, built from the flow prototype with these tokens. The prototype predates some of them; the differences are listed under [Differences from the flow prototype](history.md#differences-from-the-flow-prototype).

## Principles

1. **The interface is neutral. Colour comes from the pupils' palette.** Each pupil is a notebook with one cover colour. Outside the pupil, colour appears in five places only: the stationery objects (below), which use the six pupil colours on purpose and carry no meaning, the verdict of an exam question and the six marks of its result, the four small section markers of the notebook, a dot beside each examiner's name, and an error notice.
2. **One layer of tokens, named by role.** A token says what it is for (`--muted`, `--surface`, `--shelf`), not what it looks like. No token has two meanings.
3. **Components hold no raw values of a kind a token covers.** Colour, type size, weight, spacing, radius, shadow and duration always come from a token. A size that belongs to one component, such as a 128px shelf slot or a 36px swatch, stays in that component.
4. **Space separates, lines do not.** There are no dividers. The system has one outline, at 8% ink, and it is used only where a white control sits on a near-white page.
5. **Theming is done by scope, not by variants.** A screen takes a pupil's colour when `data-pupil` is set on it. The classroom uses `--page-dim` while an exam runs. Components do not know which scope they are in.

## Need X, read Y

| You need | Read |
| --- | --- |
| A token's purpose, or which token to use | [tokens.md](tokens.md); the values are only in [`app/tokens.css`](../../app/tokens.css) |
| Which component exists and where it lives | [components.md](components.md) |
| To add or change a primitive in `components/ui/` | [primitives.md](primitives.md) |
| Where a screen announces changes to a screen reader | [announcements.md](announcements.md) |
| The lesson: conversation, composer, ways to teach (`components/room/Room.tsx` and its hooks) | [patterns/lesson.md](patterns/lesson.md) |
| The notebook panel, the source search, the pupil's menu, the drawing sheet, the knowledge map | [patterns/notebook-and-dialogs.md](patterns/notebook-and-dialogs.md) |
| The menu, the page frame and the pages around the lesson (`components/shell/`, `app/`) | [patterns/shell-and-pages.md](patterns/shell-and-pages.md) |
| The shelf, the create dialog and the first run | [patterns/shelf-and-first-run.md](patterns/shelf-and-first-run.md) |
| The exam components and the demo | [patterns/exam-and-tour.md](patterns/exam-and-tour.md) |
| Progresso, Ajustes, achievements, the teacher's sheet and the class exam | [patterns/progress-and-settings.md](patterns/progress-and-settings.md) |
| The pupil, the stationery drawings and the landing page | [patterns/pupil-stationery-landing.md](patterns/pupil-stationery-landing.md) |
| Contrast, target size, focus, the yardstick and its exceptions | [accessibility.md](accessibility.md) |
| Durations, easing and reduced motion | [motion.md](motion.md) |
| What was left out on purpose, and what is open | [decisions.md](decisions.md) |
| What was checked, when and how, and the differences from the flow prototype | [history.md](history.md) |
