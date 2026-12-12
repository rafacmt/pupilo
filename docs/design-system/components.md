# Components

The index of the components that exist today, then the rules shared by every control. A component's full description is in the pattern file of its folder. New primitives go in `components/ui/` and follow [primitives.md](primitives.md); each one gets a line here.

## Index

Each line points to the pattern file that describes the component in full. Hooks and pure modules beside the components are left out, except `useDialog`, the hook that goes with the `Dialog` primitive.

| Component | File | What it is for |
| --- | --- | --- |
| `AppShell` | `components/shell/AppShell.tsx` | The menu around every page inside the app: sidebar from 900px, floating bar and Pupilos sheet below. [shell](patterns/shell-and-pages.md) |
| `Page` | `components/shell/Page.tsx` | The frame of a page: header, optional tabs, content, in the one page container. [shell](patterns/shell-and-pages.md) |
| `SubPages` | `components/shell/SubPages.tsx` | The list and sub-page layout of Ajustes and Progresso. [shell](patterns/shell-and-pages.md) |
| `List`, `ListRow` | `components/shell/ListRow.tsx` | Rows of links or buttons with a leading drawing, a title and a muted line. [shell](patterns/shell-and-pages.md) |
| `Section` | `components/shell/Section.tsx` | A part of a page with no box: heading, line, action, body. [shell](patterns/shell-and-pages.md) |
| `Pill` | `components/shell/Pill.tsx` | A one-line label, never a control. [shell](patterns/shell-and-pages.md) |
| `Menu` | `components/shell/Menu.tsx` | The "…" menu of one object, a popover with `role="menu"`. [shell](patterns/shell-and-pages.md) |
| `Tabs` | `components/shell/Tabs.tsx` | A section's tabs, as links in one pill. [shell](patterns/shell-and-pages.md) |
| `Card`, `Empty` | `components/shell/Card.tsx` | The section card and the empty state. [shell](patterns/shell-and-pages.md) |
| `PupilFrame` | `components/shell/PupilFrame.tsx` | The slim bar of a pupil's screen. [shell](patterns/shell-and-pages.md) |
| `Flag`, `ThemeToggle`, `LanguageToggle` | `components/shell/Corner.tsx` | The theme and language buttons in the menu's corner. [shell](patterns/shell-and-pages.md) |
| `Localized` | `components/shell/Localized.tsx` | A piece of text in both languages, picked by the preference. |
| `Room` | `components/room/Room.tsx` | The lesson: conversation, composer, exam and doubt flow. [lesson](patterns/lesson.md) |
| `Composer` | `components/room/Composer.tsx` | The lesson's field and the hint line under it. [lesson](patterns/lesson.md) |
| `ChatLine` | `components/room/ChatLine.tsx` | One line of the conversation: a message or a note chip. [lesson](patterns/lesson.md) |
| `ExamPrompts` | `components/room/ExamPrompts.tsx` | The next-round card and the guess card before an exam. [lesson](patterns/lesson.md) |
| `LessonActions` | `components/room/LessonActions.tsx` | The voice, "Testar", notebook and menu buttons in the pupil's bar. [lesson](patterns/lesson.md) |
| `TeachWays` | `components/room/TeachWays.tsx` | The lesson's empty state, the ways of explaining. [lesson](patterns/lesson.md) |
| `Notebook` | `components/room/Notebook.tsx` | The notebook panel beside or over the lesson. [notebook](patterns/notebook-and-dialogs.md) |
| `SourceSearch` | `components/room/SourceSearch.tsx` | The source search dialog. [notebook](patterns/notebook-and-dialogs.md) |
| `PupilMenu` | `components/room/PupilMenu.tsx` | The pupil's "…" menu and its rename, dress and delete dialogs. [notebook](patterns/notebook-and-dialogs.md) |
| `Drawing`, `DrawingImage` | `components/room/Drawing.tsx` | The drawing sheet, and a drawing shown in the conversation. [notebook](patterns/notebook-and-dialogs.md) |
| `notebookSections` | `components/notebook/NotebookSections.tsx` | The tabs of the notebook panel. [notebook](patterns/notebook-and-dialogs.md) |
| `ExamsPage` | `components/exams/ExamsPage.tsx` | The "Provas" tab: rounds, open doubts, examiners' questions. [notebook](patterns/notebook-and-dialogs.md) |
| `FactMap` | `components/map/FactMap.tsx` | The knowledge map. [notebook](patterns/notebook-and-dialogs.md) |
| `ExamCard` | `components/exam/ExamCard.tsx` | A whole exam, as a stepper in the conversation. [exam](patterns/exam-and-tour.md) |
| `QuestionCard`, `QuestionBody`, `VerdictPill` | `components/exam/QuestionCard.tsx` | One question on its own, its body, and the verdict. [exam](patterns/exam-and-tour.md) |
| `DoubtCard` | `components/exam/DoubtCard.tsx` | A failed question held above the composer. [exam](patterns/exam-and-tour.md) |
| `StepTrail` | `components/exam/StepTrail.tsx` | What the pupil is doing while it thinks. [exam](patterns/exam-and-tour.md) |
| `ExaminerName` | `components/exam/ExaminerName.tsx` | An examiner's name with its dot. [exam](patterns/exam-and-tour.md) |
| `Tour`, `WatchTour` | `components/tour/Tour.tsx` | The demo, and the button that plays it. [exam](patterns/exam-and-tour.md) |
| `Shelf` | `components/shelf/Shelf.tsx` | The home screen with the shelf. [shelf](patterns/shelf-and-first-run.md) |
| `CreatePupil` | `components/shelf/CreatePupil.tsx` | The create dialog. [shelf](patterns/shelf-and-first-run.md) |
| `CoverFlow` | `components/shelf/CoverFlow.tsx` | The shelf as a turning row, behind "Em teste". [shelf](patterns/shelf-and-first-run.md) |
| `FirstRun` | `components/onboarding/FirstRun.tsx` | The first run, shown instead of an empty shelf. [shelf](patterns/shelf-and-first-run.md) |
| `SettingsCard` | `components/onboarding/SettingsCard.tsx` | The one-time card in the lesson offering the settings. [shelf](patterns/shelf-and-first-run.md) |
| `HowItWorks` | `components/onboarding/HowItWorks.tsx` | The "Como funciona" page. [shell](patterns/shell-and-pages.md) |
| `Medal`, `Badge` | `components/achievements/Medal.tsx`, `components/achievements/Badge.tsx` | An achievement's medal, and its row with name and progress. [progress](patterns/progress-and-settings.md) |
| `AchievementsPanel` | `components/achievements/AchievementsPanel.tsx` | The body of the "Conquistas" page. [progress](patterns/progress-and-settings.md) |
| `AchievementMoment` | `components/achievements/AchievementMoment.tsx` | The short notice of an achievement just earned. [progress](patterns/progress-and-settings.md) |
| `LevelMark` | `components/achievements/LevelMark.tsx` | A pupil's level as a ring of four parts. [progress](patterns/progress-and-settings.md) |
| `MissionCard` | `components/achievements/MissionCard.tsx` | The pupil's next step above the composer. [progress](patterns/progress-and-settings.md) |
| `Diploma` | `components/achievements/Diploma.tsx` | The diploma, drawn on a canvas. [progress](patterns/progress-and-settings.md) |
| `DiplomaPage` | `components/diploma/DiplomaPage.tsx` | The diploma section with its name field and actions. [progress](patterns/progress-and-settings.md) |
| `Overview`, `Teaching`, `Badges`, `Achievements` | `components/insights/Insights.tsx` | The sub-pages of Progresso. [progress](patterns/progress-and-settings.md) |
| `Levels` | `components/insights/Levels.tsx` | Progresso's "Níveis e título". [progress](patterns/progress-and-settings.md) |
| `Appearance`, `Study`, `DevTools`, `VoiceSettings` | `components/preferences/Preferences.tsx` | The sub-pages of Ajustes that hold preferences. [progress](patterns/progress-and-settings.md) |
| `YourData`, `Transfer`, `EraseAll` | `components/manage/YourData.tsx`, `components/manage/Transfer.tsx`, `components/manage/EraseAll.tsx` | "Seus dados": export, import and erase all. [progress](patterns/progress-and-settings.md) |
| `Privacy` | `components/manage/Privacy.tsx` | The privacy text. [progress](patterns/progress-and-settings.md) |
| `ResultSheet` | `components/sheet/ResultSheet.tsx` | The sheet for a teacher. [progress](patterns/progress-and-settings.md) |
| `ClassExam`, `ClassJoin` | `components/teacher/ClassExam.tsx`, `components/teacher/ClassJoin.tsx` | The class exam for a teacher, and the page a student opens. [progress](patterns/progress-and-settings.md) |
| `Pupil` | `components/pupil/Pupil.tsx` | The live pupil, in the style the preference picks. [pupil](patterns/pupil-stationery-landing.md) |
| `DrawnPupil` | `components/pupil/Drawn.tsx` | The drawn pupil in SVG. [pupil](patterns/pupil-stationery-landing.md) |
| `Pupil3D` | `components/pupil/3d/Pupil3D.tsx` | Vini's 3D notebook, loaded only when the preference picks it. [pupil](patterns/pupil-stationery-landing.md) |
| `PupilAvatar`, `useStill` | `components/pupil/Still.tsx` | A pupil's still and its avatar. [pupil](patterns/pupil-stationery-landing.md) |
| `Stationery`, `PupilBook`, `PupilFront`, `ShelfBook`, `ShelfBoard` | `components/stationery/Stationery.tsx` | The stationery drawings, the pupil as a notebook, the shelf. [pupil](patterns/pupil-stationery-landing.md) |
| `OriginMark` | `components/voice/OriginMark.tsx` | The mark for how a fact was taught. [notebook](patterns/notebook-and-dialogs.md) |
| `Icon` | `components/icons.tsx` | The one line icon set. [pupil](patterns/pupil-stationery-landing.md) |
| `Landing`, `LivePupil`, `Reveal` | `components/site/Landing.tsx`, `components/site/LivePupil.tsx`, `components/site/Reveal.tsx` | The public page at `/`. [pupil](patterns/pupil-stationery-landing.md) |
| `Button`, `ButtonLink` | `components/ui/Button.tsx` | A pill button with a visible label, and the same look on a link to another page: primary, quiet or ghost, rendering the global class of that name. [primitives](primitives.md) |
| `Swatch` | `components/ui/Swatch.tsx` | One colour to pick, a native radio in a named group: the cover colour in the create dialog and the first run, the ink in the drawing sheet. [primitives](primitives.md) |
| `Segmented` | `components/ui/Segmented.tsx` | A single choice among a few, native radios drawn as equal segments with a pill that slides to the chosen one: the settings' language, theme, pupil style and how the user teaches. [primitives](primitives.md) |
| `Switch` | `components/ui/Switch.tsx` | A setting turned on or off at once, a button with `role="switch"` whose whole row toggles: the settings' reduced motion, voice, "Modo desenho" and the experimental shelf. [primitives](primitives.md) |
| `Dialog` | `components/ui/Dialog.tsx` | A modal dialog, the native `<dialog>` named by its title; the drawing sheet, the create dialog and the pupil menu's rename, accessories and delete. [primitives](primitives.md) |
| `useDialog` | `components/ui/useDialog.ts` | Opens a `Dialog` when it mounts, plays its exit, closes it on Escape and on a click outside; used by `Drawing`. [notebook](patterns/notebook-and-dialogs.md) |
| `IconButton` | `components/ui/IconButton.tsx` | A primitive: a 44px button with one icon and a required `label` as its accessible name, in the global `icon`, `round` or `close` class. Used by `AppShell`, `Menu`, the theme and language toggles in `Corner`, the close buttons of `Notebook`, `SourceSearch`, `Drawing` and `CreatePupil`, `Drawing`'s undo and redo, `Composer`'s draw, send and microphone buttons, and `FirstRun`'s back button. [primitives](primitives.md) |
| `Field` | `components/ui/Field.tsx` | A primitive: a real `<label>` tied to an input or a textarea, with an optional hint and error; the label is visible (WCAG 3.3.2) except in the shelf's search pill (`ShelfSearch`), whose `hideLabel` keeps it for screen readers only. Used by `ResultSheet`, `DiplomaPage`, `ClassExam`, `ClassJoin`, `SourceSearch` and `ShelfSearch`. [primitives](primitives.md) |
| `Notice` | `components/ui/Notice.tsx` | A primitive: an error notice with `role="alert"`, in the screen's own notice class. Used by `SourceSearch` when a search fails. [primitives](primitives.md) |

## Controls

Every interactive component takes `:focus-visible` as a 2px ink ring with a 2px offset, and scales to 0.96 while pressed; a sidebar row, wider than any button, scales to 0.98.

| Component | What it is | Variants and states |
| --- | --- | --- |
| Button | One height, pill shape; a label too long for a narrow screen wraps onto balanced lines with 8px above and below. | Primary, quiet (subtle fill), ghost (no fill until hovered, for actions in a row, a footer or a menu). Hover (quiet and ghost), pressed, focus, disabled. |
| Round button | `IconButton`: a 44px circle with one icon and an accessible name, which the type requires. | Default (`round`: white, outlined), `icon` (no fill, muted, `--hover` on hover: close, mute), send (primary). Hover, pressed, focus, disabled. |
| Pill button | An icon, a label and a counter, such as "Caderno 4". | Hover, pressed, focus. |
| Field | `Field`: a `<label>` tied to an input, or a textarea with `multiline`; a hint and an error tied by `aria-describedby`, the error also setting `aria-invalid`. The label is visible above the control (WCAG 3.3.2, 2.5.3), except in the shelf's search pill, where `hideLabel` keeps it for screen readers only; where a screen gives it no style of its own it uses `--text-xs`, `--weight-medium` and `--muted`. The edge is `--field-border`, 3:1 (WCAG 1.4.11). | Empty, filled, focus, error. |
| Chip | A suggestion that fills a field. | Hover, pressed, focus. |
| Colour swatch | `Swatch`: picks the cover colour or the drawing's ink. A native radio in a named group, drawn invisible over the colour and named by it; the arrow keys move the choice (APG "Radio Group"). | Cover: default (round), selected (rounded square with an ink ring), focus. Ink: default (round, 1px `--border` ring), selected (ink ring 2px out), focus. |
| Segmented control | `Segmented`: two to four options of one setting inside a fieldset named by its legend. Native radios, invisible over equal segments; a `--surface` pill slides to the chosen one (APG "Radio Group"). | Default (`--muted` label), chosen (`--ink` label on the pill), hover, focus. The pill does not move under reduced motion. |
| Switch | `Switch`: a yes-or-no setting that applies at once. The whole row is one button with `role="switch"` and `aria-checked`, its text on the left and a 48 by 28 track on the right (APG "Switch"). | Off (`--border` track), on (`--success` track, knob moved right), hover, focus. The knob does not move under reduced motion. |
| Notice | Something went wrong and the user can act on it. `Notice`, announced with `role="alert"`. | Error. |
| Dialog | `Dialog`: a modal overlay opened with `showModal()`, which keeps focus inside, makes the page inert and closes on Escape; named by its visible title through `aria-labelledby`; focus returns where it was on close (APG "Dialog (Modal)"). Its shape comes from the caller: centred, or a sheet from the bottom edge on a phone. | Closed, open, closing (`data-closing`, with `useDialog`). |

Notes that are easy to get wrong:

- There is one primary button per screen.
- Overlays are of two kinds. Eight are native `<dialog>` elements opened with `showModal()`: the create dialog (`CreatePupil`), the source search (`SourceSearch`), the pupil menu's rename, accessories and delete dialogs (`PupilMenu`), the drawing sheet (`Drawing`), the Pupilos sheet on a phone (`AppShell`) and the demo (`Tour`). One is an element with `role="dialog"` and its own focus handling: the notebook panel (`Notebook`), a modal dialog only while it covers the lesson and a complementary region when docked.

- A verdict always carries its word ("Certo", "Errado"), not only its colour. The current exam step is shown by brightness, not by hue.
- A swatch is 36px and its touch area is extended to 44px. Suggested topic chips are 32px tall and offer a shortcut for typing. Accessory choices are at least 44px wide and tall, including the sticker buttons.
- Notebook entries are 12px apart and have no dividers.
- An empty section says what will appear there.
- Icons are one set: 20px, 2px stroke, round caps. No text glyph is used as an icon.
