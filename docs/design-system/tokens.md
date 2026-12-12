# Tokens

How each token is used. The values live only in [`app/tokens.css`](../../app/tokens.css), which `app/globals.css` imports once; this file never copies them, so the two cannot drift apart. Read the value there.

## Colour

### Interface

| Token | Use |
| --- | --- |
| `--ink` | Main text, headings, the focus ring. |
| `--muted` | Support text, labels, placeholders. There is no lighter text level. |
| `--disabled` | Text and icons of a disabled control. In the light theme it is under 3:1 on `--page`, `--surface` and `--subtle` (2.54, 2.65 and 2.36:1); "Contraste: Alto" on the preferences page (`data-contrast="high"` on the root) darkens it to #838895, which reaches 3.40, 3.55 and 3.17:1 (WCAG 1.4.11). The dark value reaches 3:1 in both modes. |
| `--page` | Screen background. |
| `--surface` | Dialogs, the drawer, fields, round and pill buttons. |
| `--subtle` | The quiet button, the preview stage, hover fills, disabled fills, the sidebar. |
| `--hover` | The fill of a menu row under the mouse, on any background. |
| `--border` | The outline of chips, round and pill buttons and cards, drawn through `--ring`. Translucent and decorative: under 3:1. |
| `--field-border` | The edge of a text field, the composer included. #838895 in the light theme, #6f7480 in the dark, which reaches 3:1 on `--page`, `--surface` and `--subtle` in both (3.40, 3.55, 3.17 light; 3.93, 3.51, 3.05 dark; WCAG 1.4.11). |
| `--page-dim` | Room background while an exam runs inside the conversation. |
| `--scrim` | Behind a dialog. |
| `--primary` | Fill of the main button. Inside a `data-pupil` scope it is the pupil colour. |
| `--on-primary` | Text on `--primary`. |
| `--success` | The verdict of a right answer. |
| `--danger`, `--danger-soft` | The verdict of a wrong answer; the text and background of an error notice. |
| `--shelf`, `--shelf-edge` | The board of the shelf and its lower edge. |
| `--wood` | The light wood of the wall shelf (`<ShelfBoard wall />`). |
| `--shadow` | Under the composer, the floating menu bar and a doubt card. Its blur reaches 12px to each side (16px below), so a scroll container that holds it needs `--space-3` of padding inside; nothing cuts a shadow. |
| `--shadow-overlay` | Under a dialog or the drawer. |
| `--ring` | `1px solid var(--border)`, for `outline: var(--ring)`: the 1px edge of a card, field or round button. An outline, not a `box-shadow`, because forced-colours mode keeps it; on a field, add `outline-offset: -1px` to draw it inside. An element that can take focus and carries the ring repeats the 2px ink ring in its own `:focus-visible` rule. |

### Pupil colours

Six cover colours, one token each. A scope picks one with `data-pupil="blue"`, which sets `--pupil` and `--on-pupil` and points `--primary` at them. `--pupil-tint` is derived in CSS as 16% of the pupil colour over the page. `--pupil-bubble` is 22% of the pupil colour over white, with `--on-pupil-bubble` ink, in both themes. The user's bubble is `--bubble-me` (black in light, in dark the surface raised 20% toward ink) with `--on-bubble-me` (white).

| Token | Text on it |
| --- | --- |
| `--pupil-yellow` | ink |
| `--pupil-orange` | ink |
| `--pupil-pink` | ink |
| `--pupil-purple` | white |
| `--pupil-blue` | white |
| `--pupil-cyan` | ink |
| `--pupil-red` | the heart eyes, the Christmas hat, the heart glasses' frame and, mixed with the cover colour, the angry flush; main's red cover uses it too |
| `--pupil-blank` | the first run's blank notebook, before it has a colour; never a pupil's colour |

Rules:

- The pupil colour fills the main button and the send button of its scope.
- The tint is used in two places: the classroom background, as a gradient from the tint at the top to the page at 62% of the height, and the chip that says a fact was noted.
- The pupil colour is never a text colour. It signals one status only: an accepted answer among the six marks of an exam result.
- `--on-pupil` uses fixed ink or white, not `var(--ink)`, so its contrast with the cover does not change with the theme.

### Notebook sections

| Token | Section |
| --- | --- |
| `--section-facts` | What the user taught. |
| `--section-guesses` | What the pupil concluded, each with the facts it came from. |
| `--section-doubts` | Questions failed in the last exam. |
| `--section-exam` | The last exam. |
| `--section-words` | The notebook panel's "Vocabulário" tab: each word of the taught facts. Not on the character. |

These are the colours of the four tabs on the character, and they are the same for every pupil. In the interface they appear only as the square in each tab of the lesson's notebook panel, as the 12px square before the title of a section card on a pupil's pages, and as the 8px marker of the noted chip. The name carries the meaning; the marker links it to the tab. Map node numbers and the shelf's doubt count use `--on-section` on their section colours in both themes. The character should read these four values from the token file, so the two cannot drift apart.

On the character, each tab has a thin edge in a darker shade of its own colour. Without it a tab can be lost on a cover of the same colour family: measured contrast between cover and tab is 1.1 for yellow and doubts, 1.3 for cyan and facts, and 1.8 for purple and guesses. Changing the cover colours would not solve it, because four of the six share a hue with some tab. Lighter tab colours were tried and rejected: they fade on the yellow cover (1.0 to 1.3) and as markers on a white surface (1.2 to 1.6). The edge belongs to the character and is not a token; it is derived from the tab's colour, as the cover's pressed details are derived from the cover.

### Examiners

| Token | Examiner |
| --- | --- |
| `--examiner-1` | Professora Exata |
| `--examiner-2` | Seu Porquê |
| `--examiner-3` | Tia Exemplo |

The order is the order of `EXAMINERS` in `lib/core/exam.ts`. Each value is used only as an 8px dot beside the examiner's name. The three are muted on purpose, so the pupil stays the only saturated colour on the screen. The name carries the meaning; the dot helps tell three people apart at a glance.

### The exam scene

While an exam runs, the classroom uses `--page-dim` for the room and the composer dock. The token follows the current theme. The earlier global `.stage` scope still defines fixed dark values in `app/tokens.css`, but the classroom no longer uses it.

### The dark theme

The whole application also has a dark theme, from Vini's #7: each colour token is `light-dark(light, dark)` in `tokens.css`, and `globals.css` sets `color-scheme` to follow the device, or holds light or dark when the user picks "Claro" or "Escuro" on the preferences page (`data-theme` on the root). "Contraste: Alto" adds `data-contrast="high"` on the root, which overrides only `--disabled`, and only its light value. The pupil colours, the section colours and the examiner dots keep one value. The stationery, the medals and the pupil read the tokens, so they follow, with their shading turned toward the page (see the stationery rules in [patterns/pupil-stationery-landing.md](patterns/pupil-stationery-landing.md)); the drawing sheet keeps white paper and black ink, since a drawing is kept as an image. Contrast in the dark theme was not measured.

Contrast ratios computed from the token values are in [accessibility.md](accessibility.md#contrast).

## Type

One family, six sizes, three weights, two line heights. Four sizes form a scale; `--text-speech` is named for its one use, and `--text-display` is the landing page's display size, which grows with the width of the window.

| Token | Use |
| --- | --- |
| `--font` | Everything. Provisional: the system font stack. |
| `--text-display` | Display text on the landing page only. |
| `--text-xl` | Screen titles, exam questions. |
| `--text-lg` | The product name, dialog and drawer titles, the pupil's name. |
| `--text-speech` | What the pupil says, in the classroom and in the exam. |
| `--text-md` | Body, fields, buttons, the user's bubble. The default. |
| `--text-xs`, `--text-sm` | Labels, support text, chips. Nothing is smaller. |
| `--weight-regular`, `--weight-medium`, `--weight-semibold` | Text; buttons and labels; headings. |
| `--leading-tight`, `--leading` | Headings; running text. |
| `--tracking`, `--tracking-tight` | All text, set on `body`; every `h1`. Taken from Agenti-quette, a uistash reference, which tracks its 24px titles at -0.03em and its 16px rows at -0.01em. |

The text size on the preferences page, 100% to 140%, sets `--text-scale` on the root (`data-text` 1 to 4 in `tokens.css`), and every size above is its base times that scale. The bases are in `rem`, so they also follow the font size set in the browser (WCAG 1.4.4); at the browser's default of 16px they are 13, 16, 18, 20 and 24px, and the display size runs from 32 to 52px. The preference does not change the root font size, so the two multiply once and never compound. Field text is `--text-md`, 16px at the default, so that phones do not zoom on focus. Weight never changes on hover or selection, because that would shift the layout. Numbers that change, such as the score and the notebook counter, use tabular figures.

## Space, size and radius

| Token | Typical use |
| --- | --- |
| `--space-1` | Between the lines under the character; padding of the note chip. |
| `--space-2` | Between two buttons; between chips. |
| `--space-3` | Between notebook entries; bubble padding. |
| `--space-4` | Between turns of the conversation; field padding. |
| `--space-5` | Dialog and drawer padding; side padding of a button. |
| `--space-6` | Between notebook sections; between the blocks of a screen. |
| `--space-7` | Reserved for the top of a screen. |
| `--control` | Height of every button and field; the minimum touch target. In `rem`, like the text, so a control grows with the browser's font size: 44px at the default 16px. |
| `--radius-xs` | The lower corners of the shelf. |
| `--radius-sm` | Reserved for small insets. |
| `--radius-md` | Fields, the preview stage, notices, shelf slots. |
| `--radius-lg` | Dialogs, the drawer, the bubble. |
| `--radius-tail`, `--radius-tail-cut` | The elliptical base and the inner curve of each speech tail. |
| `--radius-full` | Buttons, chips, swatches, progress steps. |

The page container, `--page-width` and `--page-gutter`, is described in [patterns/shell-and-pages.md](patterns/shell-and-pages.md#pages-outside-the-classroom).

The space and radius tokens stay in px.

Rules:

- Space tokens are for padding, gap and margin only. They are not used as a radius or as the size of a thing.
- When in doubt, use the larger step.
- A nested corner is concentric: inner radius = outer radius − the padding between them. The composer's radius is computed that way, as half the control height plus its padding (22 + 8 = 30), so the round send button nests exactly in the corner.

## Motion

The duration and easing tokens are in [motion.md](motion.md).
