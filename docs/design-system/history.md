# History

Dated notes: what was measured or checked, how, and when; and how the application differs from the flow prototype it was built from. A check describes the code as it was then.

## What was checked

A headless measurement pass was run on a static page that draws every component and the five screens of the flow with these tokens, in the light scope:

| Rule | Items measured | Outside tolerance |
| --- | --- | --- |
| Concentric corners and equal insets (±1px) | 9 | 0. The close button of the dialog was flagged and dismissed: it has no painted shape at rest. |
| Optical centring of single-line labels (±0.5px) | 43 | 0 |
| Pills as wide as their content (±1px) | 29 | 0 |

The `.stage` scope was reviewed by eye and not measured. The flow prototype itself was not measured. The application's screens were checked with headless screenshots on desktop and at 390px wide, not measured; there is no automated regression check yet.

On 2026-11-29, after five user evaluations, the first run, the shelf, a pupil's pages, the settings and the diploma page were walked headless at 360, 375, 390 and 1100px with invented pupils and every route call blocked or faked:

| What | Result |
| --- | --- |
| Horizontal overflow of the page | None on any screen. |
| A pupil's tabs | Nothing hidden at 360, 375 or 390px (51, 36 and 21px were hidden before). |
| The settings tabs | Still scroll sideways under 480px (111px hidden at 375px). The edge has no fade. |
| The doubts pill on the shelf | Inside its slot at every width. |
| The diploma sheet and the bottom bar | The sheet ends above the bar when scrolled to the end; the overlap an evaluator reported was not reproduced on the current shell, and the page was not changed. |

Load was measured on the production build (`next build`, `next start`), at 375px, with the network held to 1.6 Mbit/s and 150 ms and the processor slowed four times, three runs each: on the shelf the first pupil name appears at 3.0 s, with its image in the same frame; in the lesson the text appears at 2.3 s and the 3D pupil at 3.0 s. The page transfers 282 KB of script. The pupil's loading was left as it is. Splitting the 3D scene out of the first script would bring the text earlier and was not tried. The drawn SVG pupil has since become the default, and the 3D pupil stays as a choice in "Estilo do pupilo". three.js is still a dependency: `components/pupil/Pupil.tsx` loads the 3D scene on demand, only for that choice. These numbers were not measured again.

Not checked: a real phone, Safari, a screen reader, dictation with a microphone, and the lesson with the settings card mounted.

## Checks of single screens

### Ways to teach

Checked headless on a stand-in page, not in the lesson, at 1100, 375 and 360px: no horizontal overflow, the field inside the screen with six cards (at 360 by 640 too), and a press putting the sentence start in the field.

### The exam in the conversation

Checked with a static page outside the repository, at 680px and 390px: no horizontal overflow, and every state above captured. The type check and the linter pass. The classroom uses them for the exam in the conversation and for the doubt cards; that flow was checked headless with the routes faked.

### The first run

Checked headless at 375px and 1100px with the route faked, once failing and once answering: no horizontal overflow, no console error, focus on each step's field or button, the text still in the field after the failure, and one primary button on every step. From load to the first request to `notes` there are 4 screens and 5 presses with a suggested topic; the nine-step version had 6 and 7, counted the same way. Dictation was captured with a stand-in for the browser's speech recognition, not with a microphone.

### The demo

Checked headless in Portuguese at 1280px and 375px, light and dark, and in English at 375px: no horizontal overflow, the hover and keyboard-focus pause, Esc, the stored key and the still frames under reduced motion.

### Pages outside the classroom

Checked on the development server with a headless browser, at 1280px and 390px, with invented pupils: no horizontal overflow and no console error on the three routes, the empty state, and the delete confirmation.

### The knowledge map

Checked with a headless browser on a static build of the components (bundled with esbuild, not by Next): a map of 3 facts and one of 28 facts, 2 guesses and 2 open questions, at 375px and 1280px, with no horizontal overflow; and a full map of 46 entries in fields of 280px and 343px, with 6.6px and 8.2px between the two closest nodes. Wired into the notebook modal and `/me`, it was checked again on the development server at 375px and 1100px with a 4-fact and a 28-fact notebook. Not checked: a screen reader and a touch device.

## Differences from the flow prototype

The prototype defines the structure of the screens, and that structure does not change. It was written before some of these tokens existed, so it holds values the application should take from this system instead.

| In `flow.html` | In the system |
| --- | --- |
| `--board`, `--board-edge` | `--shelf`, `--shelf-edge`, same values. |
| `--shadow` is a colour; the composer's shadow is a literal | `--shadow-overlay` and `--shadow`, both complete values. |
| One `--duration` | `--duration-fast` for hover and press, `--duration-base` for entering. |
| A literal 18px for the pupil's speech | `--text-speech`. No existing size token was renamed. |
| Score size as a literal `clamp()` | `--text-lg` with tabular figures, the size of a count inside a card. |
| Composer radius 28px | Computed, 30px. |
| Bubble radius 20px, tail 6px | `--radius-lg`, tail `--radius-xs`. |
| Markers 10px in the drawer, 8px in the note chip | 8px in both. |
| Press `scale: .97` | `scale: 0.96`. |
| `.exam` with `--right`, `--wrong` | Originally `.stage` with `--success`, `--danger`; the classroom now dims with `--page-dim`. |
| Verdict text `#17171a` | `var(--page)`, so the same class works on a light screen. |
| Room tint and note chip mixed inline | `--pupil-tint`, one value for both. |
| `--pupil` and `--on-pupil` set inline from a table in the script | `data-pupil="blue"`; the values are in the token file. |
| Section colours taken from `PupilNotebook.SECTIONS` | `--section-*` tokens. |
| Swatch with a white border and a ring at rest | No ring at rest; touch area extended to 44px. |
| `×` and `+` typed as text | Icons from the one stroke set. |
| Hover styles on every device | Only where a mouse exists. |
| Reduced motion removes every transition | Movement and scale are removed; colour changes stay. "Reduzir" on the preferences page sets `data-motion="reduce"` on the root, which stops every CSS animation and transition, and the 3D pupil, the room's greeting and the notebook's scroll check it beside the system setting (`reducedMotion` in `lib/preferences.ts`). The 3D pupil pauses rendering offscreen. With reduced motion it draws a static frame when its appearance changes. |
| The composer is a one-line input | Still a one-line input. Growing upward with the text was planned and is not built. |
| No error state | Notice. |
