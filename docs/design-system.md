# Design system

Pupilo's interface is built from one file of design tokens and a small set of components. This document lists them, gives the rule for using each, and records what was measured and what was left out.

The tokens are in [`app/tokens.css`](../app/tokens.css), which `app/globals.css` imports once. The screens this system serves are the ones in [`prototypes/pupil-flow`](../prototypes/pupil-flow). The character is not part of this system: [pupil-character.md](pupil-character.md) is its contract and wins wherever the two meet.

## Status

The structure, the names and the rules are settled. Two groups of values are provisional until the brand is defined: every colour value, and the type family, which is the system font stack for now. Changing them means editing `app/tokens.css` only.

The application's screens are in `components/`, built from the flow prototype with these tokens. The prototype predates some of them; the differences are listed under [Differences from the flow prototype](#differences-from-the-flow-prototype).

## Principles

1. **The interface is neutral. Colour comes from the pupils' palette.** Each pupil is a notebook with one cover colour. Outside the pupil, colour appears in five places only: the stationery objects (below), which use the six pupil colours on purpose and carry no meaning, the verdict of an exam question and the six marks of its result, the four small section markers of the notebook, a dot beside each examiner's name, and an error notice.
2. **One layer of tokens, named by role.** A token says what it is for (`--muted`, `--surface`, `--shelf`), not what it looks like. No token has two meanings.
3. **Components hold no raw values of a kind a token covers.** Colour, type size, weight, spacing, radius, shadow and duration always come from a token. A size that belongs to one component, such as a 128px shelf slot or a 36px swatch, stays in that component.
4. **Space separates, lines do not.** There are no dividers. The system has one outline, at 8% ink, and it is used only where a white control sits on a near-white page.
5. **Theming is done by scope, not by variants.** A screen takes a pupil's colour when `data-pupil` is set on it. The exam is darkened by the `.stage` class. Components do not know which scope they are in.

## Stationery

The app's icons and illustrations are objects of school stationery drawn in isometric view: a card box, a pencil, a ruler, an eraser, a rubber stamp, a report card, a slate (`slate`), a desk microphone (`mic`), a staircase of three blocks (`steps`) and an open guidebook (`guide`), plus the pupil itself as a standing notebook. They are drawn in `scripts/stationery/figures.mjs` with the Anatomy kit and written by `npm run stationery` as SVG markup to `components/stationery/figures.ts`; `Stationery` and `PupilBook` (`components/stationery/Stationery.tsx`) draw them inline, so they read the tokens. Rules:

- There are no ink outlines (Rafa's and Vini's choice, "soft"). An object's shape comes from its lit top, which is its colour mixed 16% toward paper, from the kit's four flat side tones and from a soft contact shadow under it. Thin lines stay only inside an object, where they carry meaning: ruled rows, chalk, the guidebook's leaves, the elastic. Dashed outlines stay for empty places.
- Every colour comes from a token. A face turned from the light is its colour mixed toward ink, never toward white; there are no gradients. In the dark theme, and inside a `.stage` scope, ink is light, so the faces, the shadow and a pupil's eyes mix toward the page instead and stay darker than the top; paper parts turn light. `stillOf` resolves these colours in the current theme before writing them into an image.
- The pupil's covers are joined by a curved spine as thick as a cover, with the page block following its curve, and the front cover has a cloth band down its left edge in ink and paper over the cover at a low opacity (`pupilParts` in `scripts/stationery/figures.mjs`), so the notebook reads as a book on the shelf, in the menu and in the lesson.
- The pupil is drawn in the stationery's soft style by default; "Estilo do pupilo" in "Ajustes › Aparência" switches every pupil on screen to Vini's 3D notebook instead. The shelf boards and the menu's figures stay stationery in both.
- `PupilBook` and `PupilFront`, the pupil seen from the front, take the colour of the nearest `data-pupil` scope. `PupilFront` and `ShelfBook` take the pupil's `sections` (`sectionsOf`) and draw each tab as the live pupil does: hidden while its section is empty, the exam tab once an exam was taken, and at one of the same eight lengths (`TABS` in `figures.ts`, picked by `tabsMarkup`); without `sections` every tab is full. `<PupilFront ghost />` is the empty place for a new pupil: the same front in `--pupil-blank` mixed 55% into `--page`, opaque, with no tabs and its pages grey, with a "+" pressed in place of the face, like the shelf's empty place.
- An object is the same for every topic and carries no meaning about it. Nothing about an object says whether something taught is right.
- No object is drawn under 40px: below that the small parts blur. `PupilFront` has no small parts and is the one exception: 24px in the menu.
- The pupil's faces and the items it wears are drawn in `components/pupil/drawing.ts`, on the cover's plane, in the cover's units; the held calculator is a stationery object from `pupilLive`. Heart and star eyes, the tear, the note, the Z's and the worn items are the only marks on a cover not derived from its colour, since none is pressed into it.
- `star`, a star sticker in the pupil's colour with a die-cut paper edge, appears only on an exam result; it is the same at any score, so it never rewards one. The stamp is drawn but no screen uses it.

| Place | Objects |
| --- | --- |
| Menu | Prateleira the card box, Progresso a report card standing in a blue folder on a small easel, with a star sticker, Turma a slate standing on two legs, in a wooden frame with chalk writing (both standing, as Vini asked, so they read at 32px), Ajustes the eraser, Como funciona an open guidebook with a question mark and a ribbon, at 40px and `seated`: each drawing moved down by its gap from `SEAT`, so they stand on one line. "Novo pupilo" is `<PupilFront ghost />`. |
| The shelf | `ShelfBoard` and `ShelfBook`: a painted board with its thickness, a short back panel, a bracket and a screw at each end, and the pupils standing on its top face with a contact shadow, all in one oblique view. The shelf's length runs level and its depth recedes up and to the right (36°, at 0.62 of its length), so the row stays level for the names under it at any number of pupils; an isometric row would fall 0.31px for every pixel across. The view is the kit's camera turned to look along the same direction, followed by one flat transform, so the kit still decides which faces show. The board's two ends are fixed pieces and the plain middle stretches; one shelf unit is the slot's width divided by `SHELF.book`, so books and board keep one scale at 128px and 96px slots. "Novo pupilo" is the empty place on the board, `ShelfBook ghost`: the same notebook as a pupil on the shelf, with its spine band and no tabs, in `--pupil-blank` mixed 55% into `--page` (the pages 42%), opaque, with a "+" pressed into the cover where a pupil has its face; it lifts 4px on hover or focus like a pupil, and stays still with reduced motion. On the shelf the pupils are drawn in this view; elsewhere `PupilBook` keeps the isometric one. The shelf screen draws `<ShelfBoard wall />` by default, the wall shelf Rafa chose, with each pupil's level, name and topic under its book, and the level ring naming the level in a tooltip: one floating board in `--shelf-edge` with rounded ends and a soft shadow on the wall under it, in the same boxes, so `SHELF` lays out both. |
| The cover flow | Vini's #30, #36 and #43, behind the "Prateleira giratória" choice in Ajustes › Em teste, off by default since its isometric stills stood on a frontal board in another projection: the pupils in one row over a flat board, the chosen one risen 8px and 4% larger with its name, topic, next step and doubts under it, the others stepping back, up to 14% smaller and 35% less saturated three places away, over `--duration-base`, each the drawn still from `stillOf`. The stills are drawn in isometric view, so they are never turned: a `rotateY` of a flat picture of a 3D notebook read as a skew, not as depth. With reduced motion the change is immediate. On a wide window the pupil under the pointer or with focus is chosen and a click opens it; on a touch screen the first tap chooses and the second opens. Below 720px the row slides and snaps to the middle. Main's version drew each turn again in its 3D scene and opened a thought bubble over a pupil with doubts; neither comes back. |
| The archive | Vini's #42, in the shelf's style: "Arquivar" in a pupil's "…" menu takes it off the main shelf, the cover flow, the review card and the menu's list of pupils. Under the main shelf, only while some pupil is archived, "Arquivados": a heading, one muted line saying how to bring one back, and a second oblique board with the archived pupils standing on it at 80% opacity, with no "Novo pupilo". A book there opens the pupil, whose "…" says "Desarquivar". Main's spines lying on their side were the 3D pupil's; the drawn version keeps the books standing. |
| "Pupilos" in the menu | Each pupil in perspective, as the lesson's bar shows it, in its colour with its tabs and face, 24px wide in the bar's 32 by 44 proportion, in the sidebar, the rail and the phone's Pupilos sheet. It is `PupilStill`, a still image of that drawing (Vini's 3D notebook in the 3D style), so the list runs no animation; it is drawn again when the theme changes. `PupilFront`, the flat front, stays for the "Novo pupilo" ghost and the phone bar's stack. |
| The lesson's ways to teach | "Diga o que é" the card box, "Dê um exemplo" the eraser, "Conte por que acontece" the pencil, "Compare com outra coisa" the ruler, "Conte o passo a passo" a staircase of three blocks (`steps`) and "Ensine falando" a desk microphone (`mic`): six cards, six objects. |
| Exam result | The star beside the score, and the card box before each question in the lists that offer a source. |
| "Em números" | Facts and doubts solved the card box, topics and corrected facts the pencil, exams the ruler, open doubts the eraser. "Perguntas respondidas" keeps its bar and number, with the ruler beside the number. |

## Colour

### Interface

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#1d1f27` (light theme; dark values below) | Main text, headings, the focus ring. |
| `--muted` | `#565b6b` | Support text, labels, placeholders. There is no lighter text level. |
| `--disabled` | `#9a9fac` | Text and icons of a disabled control. |
| `--page` | `#fafafb` | Screen background. |
| `--surface` | `#fff` | Dialogs, the drawer, fields, round and pill buttons. |
| `--subtle` | `#f1f2f4` | The quiet button, the preview stage, hover fills, disabled fills, the sidebar. |
| `--hover` | `rgb(29 31 39 / 0.05)` | The current row and a pressed control without a fill of their own. |
| `--hover-mix`, `--hover-wash`, `--primary-hover-mix` | `#000` (dark `#fff`), `rgb(0 0 0 / 0.03)` (dark white at 3%), `#fff` (`#000` under a white primary) | Hover adds 3% of white over a dark or saturated fill and 3% of black over a white or grey one: `color-mix(in oklch, <fill> 97%, var(--hover-mix))` over a neutral fill, `--hover-wash` on a control with no fill, `--primary-hover-mix` over the primary. `.primary`, `.quiet` and `.round` keep their fill in `--fill` and the colour to mix in `--hover-mix`; their hover is `color-mix(in oklch, var(--fill) 97%, var(--hover-mix))` and their press `color-mix(in oklch, var(--fill) 84%, currentColor)`, so a module that colours one (the composer's send button) sets only `--fill` and `--hover-mix`. |
| `--border` | `rgb(29 31 39 / 0.08)` | The one outline: fields, chips, round and pill buttons, the composer. |
| `--page-dim` | `#eef0f3` | Room background while an exam runs inside the conversation. |
| `--scrim` | `rgb(29 31 39 / 0.32)` | Behind a dialog. |
| `--primary` | `var(--ink)` | Fill of the main button. Inside a `data-pupil` scope it is the pupil colour. |
| `--on-primary` | `#fff` | Text on `--primary`. |
| `--success`, `--success-soft` | `#1f6e43`, `#def2e5` | The verdict of a right answer: the text and fill of "Certo", and a right answer's step and mark. |
| `--danger`, `--danger-soft` | `#a83818`, `#fde6dc` | The verdict of a wrong answer: the text and fill of "Errado", and a wrong answer's step and mark; the text and background of an error notice. |
| `--shelf`, `--shelf-edge` | `#e4e5e9`, `#d3d5db` | The board of the shelf and its lower edge. |
| `--shadow` | `0 1px 2px rgb(29 31 39 / 0.06), 0 4px 12px rgb(29 31 39 / 0.06)` | Under the composer, the floating menu bar and a doubt card. Its blur reaches 12px to each side (16px below), so a scroll container that holds it needs `--space-3` of padding inside; nothing cuts a shadow. |
| `--shadow-overlay` | `0 24px 64px rgb(29 31 39 / 0.16)` | Under a dialog or the drawer. |

### Pupil colours

Eight cover colours, one token each. A scope picks one with `data-pupil="blue"`, which sets `--pupil` and `--on-pupil` and points `--primary` at them. `--pupil-tint` is derived in CSS as 16% of the pupil colour over the page. `--pupil-bubble` is 22% of the pupil colour over white, with `--on-pupil-bubble` ink, in both themes. The user's bubble is `--bubble-me` (black in light, in dark the surface raised 20% toward ink) with `--on-bubble-me` (white).

| Token | Value | Text on it |
| --- | --- | --- |
| `--pupil-yellow` | `#ffc22e` | ink |
| `--pupil-orange` | `#ff6a1f` | ink |
| `--pupil-pink` | `#f76fd3` | ink |
| `--pupil-purple` | `#8a4dff` | white |
| `--pupil-blue` | `#2f5bff` | white |
| `--pupil-cyan` | `#1cb4f5` | ink |
| `--pupil-green` | `#34a853` | ink (5.38:1; white would be 3.06) |
| `--pupil-red` | `#dc2f33` | white (4.67:1) as a cover colour; it is also the heart eyes, the Christmas hat, the heart glasses' frame, the blush and the tongue mixed with paper, and the angry flush with a little ink, laid over the cover rather than mixed with it; main's red cover uses it too |
| `--pupil-blank` | `#cfd2da` | the first run's blank notebook, before it has a colour; never a pupil's colour |

Rules:

- The pupil colour fills the main button and the send button of its scope.
- The tint is used for the classroom background, as a gradient from the tint at the top to the page at 62% of the height. The chip that says a fact was noted is not in the pupil's colour: a fact is always blue.
- The pupil colour is never a text colour. It signals one status only: an accepted answer among the six marks of an exam result.
- The exam's marks, counters and running step use `--pupil-mark`, the pupil colour, except for a red pupil, whose marks are ink: beside the verdicts' `--danger` a red mark or counter would read as a wrong answer or an alert.
- `--on-pupil` is a literal ink value, not `var(--ink)`, so it does not turn white when a pupil scope contains a `.stage` scope.

### Notebook sections

| Token | Value | Section |
| --- | --- | --- |
| `--section-facts` | `#7cc6f0` | What the user taught. |
| `--section-guesses` | `#a892f5` | What the pupil concluded, each with the facts it came from. |
| `--section-doubts` | `#ffcc40` | Questions failed in the last exam. |
| `--section-exam` | `#5fd3a0` | The last exam. |

These are the colours of the four tabs on the character, and they are the same for every pupil. In the interface they appear only as the square in each tab of the lesson's notebook panel, as the 12px square before the title of a section card on a pupil's pages, and as the 8px marker of the noted chip. The name carries the meaning; the marker links it to the tab. Map node numbers and the shelf's doubt count use `--on-section` (`#1d1f27`) on their section colours in both themes. The character should read these four values from the token file, so the two cannot drift apart.

On the character, each tab has a thin edge in a darker shade of its own colour. Without it a tab can be lost on a cover of the same colour family: measured contrast between cover and tab is 1.1 for yellow and doubts, 1.3 for cyan and facts, and 1.8 for purple and guesses. Changing the cover colours would not solve it, because four of the six share a hue with some tab. Lighter tab colours were tried and rejected: they fade on the yellow cover (1.0 to 1.3) and as markers on a white surface (1.2 to 1.6). The edge belongs to the character and is not a token; it is derived from the tab's colour, as the cover's pressed details are derived from the cover.

### Examiners

| Token | Value | Examiner |
| --- | --- | --- |
| `--examiner-1` | `#4f8f8b` | Professora Exata |
| `--examiner-2` | `#8d6aa8` | Seu Porquê |
| `--examiner-3` | `#a8853f` | Tia Exemplo |

The order is the order of `EXAMINERS` in `lib/core/exam.ts`. Each value is used only as an 8px dot beside the examiner's name. The three are muted on purpose, so the pupil stays the only saturated colour on the screen. The name carries the meaning; the dot helps tell three people apart at a glance.

### The exam scene

`.stage` redefines the same tokens with dark values. The ordinary components are used inside it and need no dark variant.

| Token | Value in `.stage` |
| --- | --- |
| `--page` | `#17171a` |
| `--surface`, `--subtle` | `#26262b` |
| `--ink` | `#fff` |
| `--muted` | `#a9adb8` |
| `--border` | `rgb(255 255 255 / 0.1)` |
| `--hover` | `rgb(255 255 255 / 0.08)` |
| `--hover-mix`, `--hover-wash`, `--primary-hover-mix` | `#fff`, `rgb(255 255 255 / 0.03)`, `#000` |
| `--primary`, `--on-primary` | `#fff`, `#1d1f27` |
| `--success`, `--danger` | `#9ed48a`, `#f29c7e` |

### The dark theme

The whole application also has a dark theme, from Vini's #7: each colour token is `light-dark(light, dark)` in `tokens.css`, and `globals.css` sets `color-scheme` to follow the device, or holds light or dark when the user picks "Claro" or "Escuro" on the preferences page (`data-theme` on the root). The pupil colours, the section colours and the examiner dots keep one value. In dark: `--page` `#141417`, `--surface` `#1f1f23`, `--subtle` `#2a2a2f`, `--ink` `#ececf0`, `--muted` `#a9adb8`, `--disabled` `#6f7480`, `--border` `rgb(255 255 255 / 0.1)`, `--shelf` `#2c2c32`, `--shelf-edge` `#3a3a41`, `--pupil-blank` `#5a5e69`, `--success` `#9ed48a` on `--success-soft` `#16301f`, `--danger` `#f29c7e` on `--danger-soft` `#3a1d14`, with darker shadows and scrim. The stationery, the medals and the pupil read the tokens, so they follow, with their shading turned toward the page (see Stationery); the drawing sheet keeps white paper and black ink, since a drawing is kept as an image. Contrast in the dark theme was not measured.

### Contrast

Ratios are WCAG 2 contrast ratios computed from the token values. Text needs 4.5:1.

| Pair | Ratio |
| --- | --- |
| ink on page, on surface | 15.7, 16.4 |
| muted on page, on surface, on subtle | 6.4, 6.7, 6.0 |
| muted on the shelf board | 5.3 |
| button label on each pupil colour | 4.5 (white on purple) to 10.1 (ink on yellow) |
| `--on-section` on facts, guesses, doubts | 8.8, 6.3, 10.9 |
| verdict text on success, on danger | 5.9, 6.2 |
| danger on danger-soft | 5.4 |
| success on success-soft | 5.3 |
| stage: ink on page, on surface | 17.8, 15.0 |
| stage: muted on page, on surface | 7.9, 6.7 |
| stage: verdict text on success, on danger | 10.4, 8.3 |
| stage: success on success-soft, danger on danger-soft | 8.3, 7.2 |

Two things are below the 3:1 guideline for non-text marks, on purpose:

- The outline of a white control on the page (`--border`). The control is found by its label, its placeholder or its icon, and focus draws a 2px ink ring.
- The section markers on a white surface (1.5 to 2.6). They are never the only carrier of meaning.

## Type

One family, six sizes, three weights, two line heights. Five sizes form a scale; the sixth, `--text-speech`, is named for its one use.

| Token | Value | Use |
| --- | --- | --- |
| `--font` | the system font stack | Everything. Provisional. |
| `--text-xl`, `--text-display` | 24px | Screen titles, exam questions and display text on the landing page. |
| `--text-lg` | 20px | The product name, dialog and drawer titles, the pupil's name. |
| `--text-speech` | 18px | What the pupil says, in the classroom and in the exam. |
| `--text-md` | 16px | Body, fields, buttons, the user's bubble. The default. |
| `--text-xs`, `--text-sm` | 13px | Labels, support text, chips. Nothing is smaller. |
| `--weight-regular`, `--weight-medium`, `--weight-semibold` | 400, 500, 600 | Text; buttons and labels; headings. |
| `--leading-tight`, `--leading` | 1.15, 1.5 | Headings; running text. |
| `--tracking`, `--tracking-tight` | -0.01em, -0.03em | All text, set on `body`; every `h1`. Taken from Agenti-quette, a uistash reference, which tracks its 24px titles at -0.03em and its 16px rows at -0.01em. |

The text size on the preferences page, 100% to 140%, sets `--text-scale` on the root (`data-text` 1 to 4 in `tokens.css`), and every size above is its base times that scale. Field text is 16px so that phones do not zoom on focus. Weight never changes on hover or selection, because that would shift the layout. Numbers that change, such as the score and the notebook counter, use tabular figures.

## Space, size and radius

| Token | Value | Typical use |
| --- | --- | --- |
| `--space-1` | 4px | Between the lines under the character; padding of the note chip. |
| `--space-2` | 8px | Between two buttons; between chips. |
| `--space-3` | 12px | Between notebook entries; bubble padding. |
| `--space-4` | 16px | Between turns of the conversation; field padding. |
| `--space-5` | 24px | Dialog and drawer padding; side padding of a button. |
| `--space-6` | 32px | Between notebook sections; between the blocks of a screen. |
| `--space-7` | 48px | Reserved for the top of a screen. |
| `--control` | 44px | Height of every button and field; the minimum touch target. |
| `--radius-xs` | 4px | The tail corner of the user's bubble in the landing's hero; the lower corners of the shelf. |
| `--radius-sm` | 8px | Reserved for small insets. |
| `--radius-md` | 12px | Fields, the preview stage, notices, shelf slots. |
| `--radius-lg` | 24px | Dialogs, the drawer, the bubble. |
| `--radius-full` | 999px | Buttons, chips, swatches, progress steps. |

Rules:

- Space tokens are for padding, gap and margin only. They are not used as a radius or as the size of a thing.
- When in doubt, use the larger step.
- A nested corner is concentric: inner radius = outer radius − the padding between them. The composer's radius is computed that way, as half the control height plus its padding (22 + 8 = 30), so the round send button nests exactly in the corner.

## Components

Every interactive component takes `:focus-visible` as a 2px ink ring with a 2px offset, and scales to 0.96 while pressed; a sidebar row, wider than any button, scales to 0.98.

| Component | What it is | Variants and states |
| --- | --- | --- |
| List row | `List` and `ListRow` (`components/shell/ListRow`): an optional 32px leading slot, a title on one line and an optional muted line, both cut with an ellipsis (with the text-size preference above 100% they wrap instead, and a button in the trailing slot moves under the text when the two do not fit side by side), and a trailing slot outside the link, so a button there is never nested in it. 44px tall with a title only, 56px with a line. | Link, button, static. Hover and current (`aria-current`) fill `--hover`. `divided`: a hairline between rows, from where the text starts. |
| Section | `Section` (`components/shell/Section`): a part of a page with no box: an `h2` at `--text-md`, one muted line, one action at the right, the body. Sections in a row are divided by a hairline and `--space-6`. | With and without line, with and without action. |
| Pill | `Pill` (`components/shell/Pill`): a label of 24px on one line, never a control. | Subtle with muted text, or with ink (`tone="ink"`), with a section-colour dot. |
| Menu | `Menu` (`components/shell/Menu`): the "…" of one object, an `icon` trigger and a native popover with `role="menu"`: radius 12, inset 4, items 44px with radius 8, a divider between groups, a `--danger` item for deleting. An item may lead with an `icon` from `symbols.ts`, 20px in `--muted` (`--danger` on the deleting item). It opens below the trigger, aligned to its right edge, or above when that side has more room. On short screens the items scroll within the viewport. | Closed, open. Arrow keys, Home and End move; Esc and a click outside close it; focus goes back to the trigger. |
| Sub-pages | `SubPages` (`components/shell/`), for Ajustes and Progresso, like a chat app's settings: the page title, then a 200px list of `ListRow`s, the current one filled, beside one sub-page whose parts are `Section`s. The base address shows the first sub-page. Below 900px the base address is the list alone, divided, each row with its stationery drawing, a one-line summary of what the sub-page holds and a chevron, as phone settings indexes do (DICE, Lightyear on Mobbin), so the list says where each row leads instead of leaving five bare words over an empty screen; a sub-page shows alone (with `home`, as on Progresso, the base address on a phone is the first sub-page itself, here the overview, with the rows of the other sub-pages after it, so the page opens on content rather than on a list), the page title kept for screen readers only, with a quiet "← {title}" back to the list in the page's top row in place of the brand (`Page`'s `up`) and its first heading at `--text-xl` as the title on screen, so a phone sub-page opens on two lines, the way back and its own name, instead of four. An old `#anchor` opens its sub-page. | Wide, list, sub-page. |
| Button | One height, pill shape; a label too long for a narrow screen wraps onto balanced lines with 8px above and below. | Primary, quiet (subtle fill), ghost (no fill until hovered, for actions in a row, a footer or a menu). Hover (quiet and ghost), pressed, focus, disabled. |
| Round button | A 44px circle with one icon and an accessible name. | Default (`round`: white, outlined), `icon` (no fill, muted, `--hover-wash` on hover: close, mute), send (primary). Hover, pressed, focus, disabled. |
| Pill button | An icon, a label and a counter, such as "Caderno 4". | Hover, pressed, focus. |
| Field | A single-line input with a label above it. | Empty, filled, focus. |
| Chip | A suggestion that fills a field. | Hover, pressed, focus. |
| Colour swatch | Picks the cover colour. A button with `aria-pressed`, named by its colour. | Default (round), selected (rounded square with an ink ring), focus. |
| Shelf | A row of slots on a board, with a label under each: the level mark and the name on one line, the topic on up to two, its next step on up to three (on the main shelf only), and, when the pupil has open doubts, a pill with their count ("2 dúvidas") on its own row, never wider than the slot. | Slot with a notebook (rises 4px on hover), empty slot (a pupil greyed out with a pressed "+", rises 4px on hover or focus). With no pupil the shelf is not shown: the first run takes its place. |
| Overlay | A surface above the screen, always the native `dialog` element: the create dialog. | Closed, open. Creating a pupil closes the dialog and opens the lesson. Back or dismissal cancels pending initial notes. |
| Conversation | The pupil's speech in flat bubbles, the user's black bubble, and the chip that says a fact was noted. The transcript identifies each speaker for assistive technology with the user’s “Você” or “You”, the pupil’s name, or “Sistema” or “System” for app notices. | Pupil bubble (first of a turn, with avatar and tail; following), user bubble, note chip. |
| Composer | The field for teaching, with the send button inside. | Empty, one line, several lines. It grows upward and the button stays on the last line. As in a chat app, where the browser can listen the microphone at rest is a quiet `.icon` button, an ink glyph on the composer's surface; it fills with `--primary` only while it listens (its glyph `--on-primary`, #1d1f27 on the orange cover, 7.3:1). With text in the field the filled send button takes its place. With "Falando" the microphone is always there and larger (`--control` plus `--space-3`, its glyph 24px), the send button appears beside it once there is text, and the corners grow to stay concentric. |
| Source search | `SourceSearch` (`components/room/`), a native `dialog` 640px wide: the title, the line that the pupil learns only what the user explains, the search field, a two-character minimum hint and "Buscar", then the results. The button is disabled until the trimmed query has at least two characters and while the search runs. Each result is a card with a 1px `--border` and `--radius-md`, no shadow: the page's own image at the left, 128px at 4:3 (above the text and 2:1 below 520px), on a `--subtle` box with the site's initial, which stays when the page has no image or it fails, the image fading in once loaded; then the site's name and a 32px pill "+ Guardar" at the right, the title on up to two lines and, muted on up to five, the passage of the page most about the question, its matching words marked with `--primary` mixed 14% into the card and ink text. Above the cards, the count and how many are in the notebook. While it searches, the card box over "Buscando em" and the sites, and two still placeholder cards; when nothing fits, the card box, "Nenhuma fonte desses sites fala disso.", a hint and the sites searched. | Save: off ("+ Guardar"), on ("✓ No caderno", `--success` mixed into the surface, `aria-pressed`); pressing it again takes the source out of the notebook. Searching, results, none, failed. |
| Notebook | Flush like a chat app's side panel: full height against the right edge, 400px, `--surface` with a 1px `--border` divider, no radius and no card. From 1280px it sits beside the conversation, which keeps up to 680px centred in what is left; from 900px to 1280px it opens over the lesson with `--shadow-overlay`; below 900px it is a bottom sheet with a grab handle, at most 85% of the height. Below 1280px a `--scrim` backdrop dims the lesson, which keeps its layout and the menu as they were; a click on it or Escape closes the panel, and Tab goes round inside the panel while it covers the lesson. A plain header (a card box, "Caderno" and the counts, a close button), then one row of three underline tabs, "Fatos", "Provas" and "Mapa", each with a small dot in its section colour, the current one in ink with a 2px ink line under it. "Fatos" opens with the context box ("Primeira mensagem", "Reescrever", a field with "Cancelar" and "Salvar", "Anotando…" while the notes route works), then the facts as a plain numbered list: the number small, muted and tabular in a narrow column, 12px between facts, no rules, no margin line and no origin mark (Progresso counts how facts came); a fact a lesson noted is a button, "Ver na conversa", that scrolls the conversation to its message and lights it once (below 900px the sheet closes first). Under the facts, "Palpites" and "Fontes" as small muted headings over their lists. "Provas" holds the rounds and doubts, then "Diploma". No footer: printing and the teacher's sheet are in the "…" menu. | Tab: current, other. An empty part says what will appear there. It is a dialog labelled "Caderno": focus goes to its title when the user opens it and back where it was when it closes, Esc and the close button close it, and the arrow keys move between tabs. |
| Exam | Six progress steps, a verdict, the score. | Step: pending, now, right, wrong. Verdict: right, wrong. |
| Notice | Something went wrong and the user can act on it. | Error. |

Notes that are easy to get wrong:

- There is one primary button per screen.
- In the conversation both sides speak in bubbles, so each turn reads at a glance. The pupil's is flat, a light tint of its own colour (`--pupil-bubble`, the same in both themes, with dark ink) with no outline, shadow or gradient, and its tail in the same tint, `--radius-lg`, its speech larger than body text (`--text-speech`); its bubbles sit at the conversation's left edge, 8px in so the tail fits, with no avatar beside them: the pupil is already in the bar above. The user's has white text on `--bubble-me`, black in light and a raised neutral in dark, with no outline, its tail low on the right, toward the user's side. In the lesson every bubble keeps four `--radius-lg` corners and the last of a run has a tail at its bottom corner, as in a phone's messages app, after Samuel Kraft's "iOS chat bubbles in CSS": a 20px block in the bubble's colour whose bottom corner curves out 7px past the bubble's side, cut back by a block in `--page`, the conversation's background, with a 10px corner and only as wide as that corner, so the cut never stands past the log's edge and the lesson never scrolls sideways. The landing's lesson piece and the tour draw the same tail, cut back in `--subtle`, the card they sit on; in the tour only the last bubble of a run has it. The landing's hero keeps a `--radius-xs` tail corner, since its bubbles sit on dotted paper that a solid cut would show: the user's bubble stands left of the pupil, so its tail corner is low on the left, away from the pupil. The conversation starts right under the pupil and grows down, with no gap above it. Its lines fade out at the top over `--space-6`; at the bottom the conversation runs `--space-6` under what follows it (a doubt card, an invitation, the field), which stacks above it, and fades out over three times that with an eased curve, so a line dissolves while it passes behind the card's top edge and rounded corners. Its bottom padding is as tall as that fade, so the last line scrolls clear of it. A touch screen has no fade, since iOS Safari stops touch scrolling in a masked scroller; the overlap and the padding stay. In the create dialog the bubble sits above the pupil, with its rounded tail pointing down at it.
- A verdict always carries its word ("Certo", "Errado"), not only its colour. The current exam step is shown by brightness, not by hue.
- A swatch is 36px and its touch area is extended to 44px. Suggested topic chips are 32px tall and offer a shortcut for typing. Accessory choices are at least 44px wide and tall, including the sticker buttons.
- Notebook entries are 12px apart and have no dividers.
- An empty section says what will appear there.
- Icons are one set, Google's Material Symbols in the Rounded style at weight 400, outlined (fill 0), filled in the text colour on the symbols' 960 grid, at 20px unless a component says otherwise. `npm run symbols` copies the paths of the icons in use from `@material-symbols/svg-400` (Apache-2.0) into `components/symbols.ts`, which `Icon` (`components/icons.tsx`) draws; a new icon is a new line in `scripts/symbols.mjs`, never a path drawn by hand. The pupil's drawings (the stationery figures, the medals and their glyphs, the level ring and the thought bubble's signs) are illustrations, not icons, and stay drawn. No text glyph is used as an icon.

## Ways to teach

`TeachWays` (`components/room/`) is the lesson's empty state: under the pupil and above the field, the line "Como você quer me ensinar?" and five or six cards, each a way of explaining. Below 600px they are one row of equal 152 by 112 cards that scrolls sideways with snapping, edge to edge of the screen, the next card showing at the right edge, and the heading aligns left with the first card. They are the same for every topic and carry no content about any of them: "Diga o que é", "Dê um exemplo", "Conte por que acontece", "Compare com outra coisa", "Conte o passo a passo" and, where the browser can listen, "Ensine falando". A press gives the room the start of a sentence for the field ("Um exemplo é ", "Isso acontece porque ", "{topic} quer dizer ", which reads right for a singular or a plural topic) and sends nothing; "Ensine falando" starts dictation. The room shows the cards while the notebook has fewer than 3 taught facts and the field is empty, once the greeting has played, with no doubt, exam or exam choice on screen; in their place the next-step card does not show. A pick puts the start in the field, focused, with the caret at the end. In the first visit the pupil above them takes the height the greeting, the cards and the field leave it, up to its own `clamp(220px, 44vh, 380px)`, and scales down to fit whole rather than being cut: the iso body's canvas is placed as the SVG's `meet` places the face, so it keeps its proportion in a box of any shape, and the 3D camera fits its box. When the cards leave, the space they give back lets it grow with them. When the user starts typing they leave in 240ms (`--duration-base`): they fade and drop 8px while their space and the room's gap below them close, so the conversation and the field move instead of jumping; clearing the field brings them back the same way in reverse, with `@starting-style`. With reduced motion they go and come back at once.

- A card is a button: `--surface` with the outline, `--radius-md`, no primary fill, so the send button stays the only primary. From 600px up there are three columns, each card with its icon above the label and the sentence start under it in `--muted`. Under 600px there are two columns of short cards, 53px tall, with the icon beside the label and no second line, so the field stays on screen.
- Each card's picture is a stationery figure (`Stationery`: the card box, the eraser, the pencil, the ruler, the staircase and the desk microphone), an illustration rather than an icon of the set.
- The cards rise once, 8px, 40ms apart. Under reduced motion they are simply there.

Checked headless on a stand-in page, not in the lesson, at 1100, 375 and 360px: no horizontal overflow, the field inside the screen with six cards (at 360 by 640 too), and a press putting the sentence start in the field.

## The exam in the conversation

Leaving the lesson stops its current exam. Questions already saved stay in the conversation.

The exam runs in the classroom as one card, `ExamCard`, a stepper: the user watches the pupil read each question, look through its notebook and answer, one question at a time. While the exam runs the card takes the conversation's place and scrolls inside, with its step marks fixed at its top; after it ends, the conversation has one line where it started and the card, now on its result, where it ended. The components are in `components/exam/`, each with its own CSS module. They fetch nothing; `ExamCard` keeps only which page is shown.

One rule comes from the product and the components do not enforce it, so the caller must: the alternatives of a question are facts from the user's own notebook, plus "Não sei". They are never answers written by the application.

| Component | What it is | Props | States |
| --- | --- | --- | --- |
| `ExamCard` | A whole exam. At the top, six step marks, 44px targets: waiting (a faint dot), current (an ink ring), "Certo" (filled in `--success`), "Errado" (filled in `--danger`), "Aprendeu depois" in the pupil's colour and "Sem nota" (a 1.5px dashed `--disabled` outline); beside them the examiner's name, and after the exam a quiet "Resultado" that leads back to the result. Below, one page: while the pupil works, the question and its trail ("Procurando no caderno"), with a `--subtle` bar in place of the name and two in place of the question until they arrive, so the page keeps its shape; then the facts offered with the ones it checked, its answer and the verdict pill. After each verdict the next question comes by itself, 1.6 s later. A step mark or the arrow keys show an earlier page, which changes nothing; the result shows as soon as the exam ends. The last page is the result, one compact summary with 20px on every side and no step row: the star at 40px; beside it the score at `--text-lg` with tabular figures, one muted line ("Você disse 3." when the user guessed, else "Rodada 1 · {topic}"), and six 12px marks 12px apart, filled in the pupil's colour or dashed, each a button (24px wide, with a 44px vertical hit area) that opens its question; at the right a quiet "Ver perguntas" with a chevron, a full-width row under the summary below 900px. Then the pupil's closing words, the doubts of this exam open, each with "Explicar", and when expanded the six questions under a hairline. | `pupilName`, `total`, `pages`, `result?`, `doubts?`, `docked?`, `onExplain(question)` | Running (docked), stepped back, result. |
| `QuestionCard` | One question on its own, for a question asked outside an exam: an examiner's visit or a doubt asked again. Its body, `QuestionBody`, is the same page `ExamCard` shows. | `step`, `total`, `examiner`, `tone`, `question`, `alternatives` (`{ fact, text }[]`, up to four), `scanning?`, `marked?`, `answer?`, `verdict?` (`'right'`, `'wrong'`, `'learned'`) | Reading, scanning, marked, answered, graded. |
| `DoubtCard` | A failed question held above the composer until the user deals with it, at most 40% of the screen tall, scrolling inside, so the conversation above it stays visible. Its actions are alike, none pre-selected: each takes `--hover` only under the pointer or with the keyboard focus. Under the question, what the pupil answered when it used a fact, then which facts it used, by number and text ("Eu usei o fato 3 para responder: “…”"), or "Não achei nenhum fato do caderno para essa." (`usedFacts` in `lib/doubts.ts`). The same words for every wrong answer, whatever the fact says. When the doubts came from an exam on an earlier day, the first card opens with the pupil's line "Voltei com {n} dúvidas da prova de {dia}." (`returningLine`). | `step`, `total`, `examiner`, `tone`, `question`, `answer?`, `actions` (`{ label, onSelect }[]`), `noted?`, `onRetry?`, `collapsed?`, `onToggle`, `onClose` | Open with numbered actions whose shortcuts work only while focus is inside the card, noted (`noted` is the number of the fact just taught), collapsed. |
| `StepTrail` | What the pupil is doing while it thinks, one step per line, shown only while it works; a finished reply keeps no steps line (Vini's #41). | `steps` (`{ label, state }[]`) | Step: done, active, pending. |

Notes:

- "Não sei" is always the last row of a question, at index `alternatives.length`. `scanning` and `marked` use that index for it.
- The number at the right of a row is the fact's number in the notebook, not its position in the card.
- `tone` is 1, 2 or 3: the examiner's position in `EXAMINERS`.
- A question never shows the right answer. Its footer holds what the pupil said and the verdict pill: "Certo" in `--success` on `--success-soft`, "Errado" in `--danger` on `--danger-soft`, always with its word, so the verdict never rests on colour alone.
- The result shows questions only. It has no answers and no criteria.
- The counter in the corner (`2/6`) takes the pupil's colour. Outside a `data-pupil` scope it is ink.
- While a doubt is open, its actions are, in order, "Explicar" (folds the card to its question and moves the focus to the field, scrolled into view), "Buscar fontes" where search is on, and "Pular"; the field's placeholder is "Explique com as suas palavras", since a whole question would be cut in the field. While the explanation's turn runs the card is hidden. "Testar" closes the doubt card and opens the exam controls. A fact taught then gets the pupil's fixed "Anotei. Posso tentar responder de novo?" with no question of its own, and, when the pupil has a sealed exam, the card offers "Perguntar de novo" even while folded; without one (an example pupil, an imported file) the card moves on to the next doubt, or closes after the last. A pupil with no sealed exam, such as an example or an imported one, cannot be asked again: its reply is an ordinary lesson reply and the card offers nothing. Scrolling the conversation up by more than 24px folds an open doubt card to its question, as reading back needs the room; it stays folded on the way down until its chevron opens it again.
- With "Modo desenho" on, a round button with a pencil drawing a line (`draw`) sits in the composer before the microphone, "Desenhar". It opens `Drawing`, a dialog with `--radius-lg` corners like the other dialogs (a sheet from the bottom edge up to 480px) with a pen, an eraser ("Borracha", `ink_eraser`, six pen widths wide, which takes away strokes and never the paper or the earlier drawing a sheet goes on from); pressing the tool in use again opens its four thicknesses (half, one, two and three times its width) as dots in a popover, kept per tool in the preferences; the rectangle and the circle draw inside the box of the drag, square on screen with Shift, and a click or tap with no drag (under 4px) places a square one fifth of the paper wide centred on it; the shape just drawn shows four corner handles (10px squares in fixed white and ink, on 24px buttons, 40px on a touch screen) that resize it from the corner across, Shift keeping it square, and the resized shape replaces itself so undo takes it away whole; the handles go with the next stroke, a tool change, undo, redo, clear or Esc, and Esc closes a popover or the handles before the sheet; with a mouse over the paper the pen and the eraser replace the cursor with a circle as wide as the stroke they will draw, the pen's in its ink and the eraser's in grey, while the rectangle and the circle keep the crosshair, a rectangle and a circle, the paper (a `tune` button that opens a list of the five, each with its ruling in a small square and a check on the one in use: Lisa, Pautada, Quadriculada, Pontilhada and Pauta musical, kept in the preferences, Pautada by default), the colour (a disc of the current ink with the `palette` icon on it in white or ink, whichever reads on that colour, every swatch at 4.5:1 or more, and a thin `--border` ring so white shows, which opens a palette of eleven, four to a row: the eight pupil colours, red, orange, yellow and green, then cyan, blue, purple and pink, then ink, grey (`--ink-grey`) and white; the icon turns white below oklch lightness 0.6, where white and ink give the same contrast), "Limpar", undo, redo and "Anexar". Each pen movement adds one segment to the preview. Releasing the pointer adds the finished stroke to the drawing. The paper stays white (`--drawing-paper`) and the ink black in either theme, since the drawing is kept as an image. The ruling is a CSS background behind the canvases, its lines in `--drawing-rule`, a little stronger in dark, every 24px (a staff is five lines 8px apart with 72px between staves); it is never painted into the image (`paintImage` in `lib/drawing.ts`). An attached drawing shows as a square thumbnail at the start of the field with a button to take it off, and the placeholder reads "Explique o desenho para {name}…". In the conversation the drawing sits above the message, at most 320px wide; when the look step finds a part the text did not explain, the pupil's reply ends with that crop and "O que é isto aqui?".
- A run of bubbles from one side is one turn (Vini's #41): bubbles in a row sit 4px apart, and only the last of each side has the tail. The note chip, "Anotado no caderno · fato 1, fato 2", is the grey `Pill` with ink text and the dot of the section it names, `--section-facts` for facts and `--section-guesses` for a guess alone, in the lesson, the first run, the tour and the landing (on the tour's and the landing's grey cards it takes `--surface`, since grey on grey would vanish); it sits on the right under the user's message it is the receipt for, and is a button: it opens the notebook panel at "Fatos" with the facts it names lit and scrolled into view (a 44px touch area on a touch screen).
- The classroom is the pupil's screen, inside the menu: its live pupil sits in the header at the header's 56px, and only the empty lesson, with the greeting or the ways to teach, draws it large above the conversation. The conversation fills the content column and the field is docked at the bottom of that column. Under 900px the bottom bar hides while the field has focus or an exam runs, and the column takes its room; it hides too while the notebook's bottom sheet is open, so the bar never covers the sheet's buttons.
- Before the first question, a card in the conversation, under "Antes de começar", asks "Quantas das 6 perguntas você acha que {name} vai acertar?", with the quiet chips 0 to 6 and "Pular". It is a system card, not the pupil's speech. The result's line repeats the guess beside the score, with no comment.
- After a round, "Testar" offers a card with one line, "Os especialistas têm 6 perguntas novas para {name}.", the primary "Começar a rodada {n+1}", "Repetir a rodada {n}" as a quiet text button with "As mesmas 6 perguntas. Não conta para o nível." under it, and a close control for "Agora não". The same card appears after every finished exam; while it, the guess card or the round choice is up, the header's "Testar" is quiet, so one primary button is on screen. The next-step card gives way to them.
- A marked row is shown three ways: the pupil's tint, a filled box with a check, and the text "(marcada)" for screen readers.
- The footer of a card is one step darker than the card (`--subtle`), with no line between them.
- `DoubtCard` shows a number beside each action. It does not listen for keys.

Motion: the scanning highlight and the check change over `--duration-fast`. The dot of the active step fades in a 1.2 second loop. With `prefers-reduced-motion` the loop stops and the check appears without scaling.

Checked with a static page outside the repository, at 680px and 390px: no horizontal overflow, and every state above captured. The type check and the linter pass. The classroom uses them for the exam in the conversation and for the doubt cards; that flow was checked headless with the routes faked.

## The first run

With no pupil in the browser, the home screen is `FirstRun` (`components/onboarding/`) instead of the shelf: six full-screen steps in one 480px column, one primary button at the bottom. Three screens come before the first fact: the welcome, the name and the topic. Once a pupil exists, "Novo pupilo" opens the short create dialog as before. A browser that never stored pupils starts with the three example pupils of `lib/examples.ts`, so a new visitor sees the shelf; the first run shows once they are all deleted.

| Step | What it shows |
| --- | --- |
| 1 | A closed notebook in `--pupil-blank` with no face, the title "Este é um caderno em branco.", and three lines, left-aligned: what the user does and what the pupil knows, what the examiners do, and that the pupil does not correct the user. Then "Começar" in ink, the line "O pupilo é uma inteligência artificial. Sem cadastro. Fica neste navegador.", and the links to "Como funciona", "Ajustes" and "Privacidade". |
| 2 | The awakening: the cover takes the default colour and the eyes open (`pupil.awoke`, 0.7 s, then a hop); only then the pupil's first bubble, "Oi! Acabei de abrir os olhos e ainda não tenho nome. Como você quer me chamar?", beside the name field and the colour swatches of the create dialog. Under reduced motion the face and the bubble appear at once. |
| 3 | The four study areas as filter chips with short labels ("Linguagens", "Matemática", "Natureza", "Humanas"; the full name is the accessible name), any number pressed or none; a pressed chip is ink. Under them, the topics suggested for the pressed areas as full-width options (the three prepared topics with none pressed), and the free field with its hint. The chosen topic says which exam it gets, inside its option: the hand-written one in the first round, or one written by the model. A topic the user typed says the same under the field. Once a topic is set, the optional question "Quanto você já sabe sobre {topic}?" with three options, none chosen; pressing the chosen one again clears it. |
| 4 | "Me conta a primeira coisa sobre {topic}.", a text field and "Ensinar". Where the browser can listen, a full-width quiet button under the field, "Toque e fale" with the microphone, dictates into the field; while it listens it is filled and says "Parar de ouvir". No placeholder or example says anything about the topic. |
| 5 | The pupil with its facts tab, the room's note chip "Anotado no caderno · fato 1, fato 2" (`notedTag`, the same text the conversation keeps) above "Anotei. Agora eu sei N coisas.", and the notebook page with the facts saved on the pupil. |
| 6 | The three examiner dots and what the exam will do, then "Continuar a aula", which opens the saved pupil's room. |

Step 1 shows the notebook blank and faceless, and its button uses ink. From step 2 the screen takes the pupil's colour, and a back button and a progress bar with one segment per step after the welcome sit above every step. Back keeps what was chosen. The areas are stored as a preference at once and can be changed on the preferences page; they never reach a route. The first run does not ask how the user prefers to teach, whether the pupil speaks, or the text size: each keeps its default, and `SettingsCard` (`components/onboarding/`) offers them once in the lesson: "Quer ajustar a voz ou o tamanho do texto?", one line saying where the settings are, and two quiet buttons, "Agora não" and "Ajustar" (a link to `/settings`). It has the look of the room's source invitation and no primary button, so the send button stays the only one. The room shows it once in this browser, the first time a lesson has a noted fact, in place of the ways to teach and the next step; either button stores `settingsOffered` in the preferences, so it never shows again. Step 4 sends one request to the `notes` route. While it waits, the pupil thinks, the bubble says "Anotando…" and the notebook page shows an empty numbered line that grows and shrinks, and stays still under reduced motion. The pupil and its first facts are saved before the preview on step 5. The preview and examiner introduction stay open until the user leaves the first run. Reloading shows the saved pupil on the shelf. Going back and teaching again updates the same pupil. The reaction on step 5 is the same whatever the fact says. When nothing was noted, the pupil says it did not understand and the step stays; when the route fails, a notice says "Não deu para anotar agora. O seu texto continua aqui." with a quiet "Enviar depois", the text stays in the field and the primary button reads "Tentar de novo". "Enviar depois" (Vini's #13) creates the pupil with a blank notebook and opens its lesson with the text back in the field, kept on the record as `unsent` until a message is sent. If a first fact was already saved, "Enviar depois" keeps it and opens that pupil's lesson with the new draft. Facts are stored as taught, with how they were taught, and the exchange opens the room's conversation. The answer to "Quanto você já sabe?" is kept on the pupil record and has one effect: with "Estou começando", and only when the source search is on, the room shows a card above the composer, "Quer ler uma fonte sobre {topic} antes de continuar?", with "Agora não" and "Procurar", hidden while an exam runs. It goes away after either button or the first message, and it is never sent to a route or a prompt. The room's greeting says "Tudo o que eu sei veio de você. Me ensina mais?" when the notebook has facts the user taught, and "Ainda não sei nada. Me ensina?" only when it is empty.

Checked headless at 375px and 1100px with the route faked, once failing and once answering: no horizontal overflow, no console error, focus on each step's field or button, the text still in the field after the failure, and one primary button on every step. From load to the first request to `notes` there are 4 screens and 5 presses with a suggested topic; the nine-step version had 6 and 7, counted the same way. Dictation was captured with a stand-in for the browser's speech recognition, not with a microphone.

## The demo

`Tour` (`components/tour/`) is a short demo that plays by itself as a full-screen dialog. "Ver a demonstração" on "Como funciona" (`/about`) opens it, and its "Começar" leads to the shelf. It does not open on its own.

It is five scenes of one scripted lesson about the Moon, about 40 seconds in all, each with one caption line under it: the user types a message and sends it; the receipt "Anotado no caderno · fato 1, fato 2" appears, both facts fly into the notebook card and the pupil hops; the pupil asks a question and makes a guess from facts 1 and 2; Seu Porquê asks an exam question, the pupil checks fact 2, gets "Certo" and the round ends with the star and "4 de 6"; a doubt card comes back saying it found no fact for the question, the user explains, and the fact is noted. The scenes use the app's own pieces: `DrawnPupil` with its reactions, `Pill` for the receipt, `QuestionCard` and `DoubtCard`, and the lesson's bubbles. The scene is decorative (`aria-hidden` and `inert`); the caption is the dialog's description and is read when it changes.

The script, in Portuguese and English, is `components/tour/script.ts`, written by the team, with no route call. The pupil's lines are the app's fixed lines (`NOTED`, and `usedFacts` for the doubt) or taught words only, and `script.test.ts` runs the word check over them. The exam shows the pupil's checked fact and its verdict, never an answer key or a criterion.

Controls: "Pausar"/"Continuar" and "Pular" at the top, then the step name, the caption, "Anterior", one dot per scene (the current one fills over its length) and "Próximo", which becomes "Começar" on the last scene. It advances by itself and pauses while the pointer is over the scene, while a control has keyboard focus, or after "Pausar". Esc skips, the arrow keys change scene, and Tab stays inside the dialog. With reduced motion every scene is shown as its last frame, nothing moves and nothing advances by itself. Under 760px the pupil and the notebook card sit in one row above the conversation, the title hides, the notebook shows its last two rows, and so that nothing is cut off the exam scene hides the field and the notebook rows, and the last scene the field, the receipt and the pupil's last line once the explanation is sent, since the doubt card already says the fact was noted.

Checked headless in Portuguese at 1280px and 375px, light and dark, and in English at 375px: no horizontal overflow, the hover and keyboard-focus pause, Esc, the stored key and the still frames under reduced motion.

## Achievements

The components are in `components/achievements/`: `Medal`, `Badge`, `AchievementsPanel`, `AchievementMoment`, and the seal drawing in `seal.ts`.

- **Medal.** Each achievement is a rosette medal drawn head-on, like the exam's star sticker: a coloured disc with its glyph, on a die-cut paper edge in a shade of the surface, with no ink outline, with two ribbon tails. `npm run medals` writes its paths to `medals.ts` from `scripts/medals.mjs`; `Medal.module.css` colours them from the tokens. The colour is a pupil colour per group, with no meaning about the result: blue for writing in the notebook, pink for the conversation, purple for linking facts, orange for exams, yellow for doubts, cyan for sources, areas and the printed sheet. The side of the disc and the turned tail are the colour mixed toward ink; there are no gradients. The glyph is white on blue and purple, and the colour mixed toward ink on the four light ones. The tier is the finish, never a number: Lápis is matte, Caneta adds a dashed enamel ring and a glint, Nanquim a milled rim in the colour mixed toward ink, with the glint. A medal not earned is a pale paper cut-out with a dashed edge and a grey glyph; while it is being worked towards, an arc in its colour runs round the disc. The badge, the panel, the moment and the landing draw `Medal`; the cover keeps its pressed seals (`sealsMarkup`), since what is pressed on a cover comes from the cover colour.

- **Cover.** `sealsMarkup` presses up to `COVER_SEALS` (3) seals into the cover, in one centred row under the face: a shallow floor and the rings and glyph, in the cover colour mixed toward ink. They are the pupil's highest tiers first, then in list order, since the record keeps no date per achievement. They show on the live pupil and in its still (the notebook modal and the diploma). The shelf, the review card and a pupil's header draw `PupilBook`, which has no seals.
- **Moment.** `AchievementMoment` sits over the pupil header's name, beside the pupil from 900px up and at the top of the screen beside the back button below, so it covers no control and stays away from the result; it takes no clicks and leaves by itself after 3.6 s. It shows one earned achievement at a time, once, after the pupil's reply has finished and never while an exam or its verdict is on screen.
- **Panel.** `AchievementsPanel` is the body of the "Conquistas" page of `/progress`, a `Section` titled "Conquistas" whose line is the count of earned achievements, with every achievement as a `Badge` row, in columns of at least 220px (two in the sub-page at 1100, one on a phone): a 48px medal, then its name, what earns it in full and, while it is under way, "N de M". Nothing is cut or left to a tooltip, which a touch screen never shows. The earned ones first under "Conquistadas" and the rest under "Para conquistar". A badge being worked towards shows the next tier's text.
- **Level.** `LevelMark` shows a pupil's level, a ring of four parts: before its name on the shelf, on the name's line (the level's name hidden for screen readers), with its name in the room and in a pupil's header, and in Progresso's "Níveis e título" beside each level, with the pupils at that level. The parts reached are the pupil's colour mixed 65% with ink, so the lightest cover (yellow) keeps 3.3:1 on the page, where plain yellow has 1.55:1 (WCAG relative luminance, the mix computed in OKLab); inside `.stage` they are the plain colour. Outside a pupil's scope, as in Progresso, they are ink. The others stay `--shelf-edge`. Levels: Calouro (created), Aprendiz (took an exam), Veterano (at least 4 of 6 in a round), Especialista (6 of 6).
- **Blank notebook.** Before it wakes it stands still: no breathing and no lean toward the pointer, so its first movement is the waking.
- **Mission.** `MissionCard` sits above the room's composer with the pupil's next step and one action, only when no doubt card, invite, source offer, exam or achievement is on screen. It blocks nothing.
- **Diploma.** The notebook panel's "Diploma" section shows the design system's `Diploma` canvas with an optional name field, "Imprimir" and "Salvar imagem". Printing hides everything but the sheet.

## Pages outside the classroom

Every page but the first run, `/class` and the landing at `/` sits inside the app shell, `AppShell` (`components/shell/`): one `<nav aria-label="Principal">`, drawn by CSS as two things.

Every page inside the shell, the 404 included, is one container, so changing page never moves the content: `Page` is `--page-width` (1040px) at most, centred in the space beside the menu, and the shell keeps `--page-gutter` around it (40px from 900px up, 24px below), both in `tokens.css`. The title sits at the same x and top on every page (measured at 1100: x296; at 1440: x328); `SubPages` puts its list and its sub-page inside that same width. From 900px up the page's header and the sidebar's top row are one line, from three tokens in `tokens.css`: `--bar-top` (16px) above both, `--bar-height` (`--control`) for the sidebar's top row and the header, and `--bar-gap` (16px) under them. The title's row is `--bar-height` tall at the top of the header, so the title shares the top row's centre line (38) on every page, open or as the rail, with the page's action beside it and its line under it. Without a line, the first block under the header, a card, a section or the tabs, starts level with "Novo pupilo" (76); a line ("Como funciona", "Turma", "Em teste", the 404, a class exam) pushes it down by its own height, to 95.5. The pupil screen is the one other template: its bar starts at the page title's x and, `--bar-height` tall from 900px up, its name shares the same centre line, its conversation keeps 680px, centred, and with the panel docked from 1280 the whole screen is centred in the space between the menu and the panel, ending a gutter before the panel. The conversation scrolls inside, under the bar, with no scrollbar of its own; its lines fade out over 32px at the top and at the bottom (above the doubt card and the field) instead of being cut, and 32px of padding lets the first and last scroll clear of the fade.

- **From 900px up, a 256px sidebar** on `--subtle`, sticky and full height, with no line against the content, laid out like a chat app's: the brand (a link to `/app`, the shelf); "Novo pupilo", a row with the greyed-out pupil (`PupilFront ghost`) that opens the create dialog; "Prateleira", "Progresso" and "Turma"; the group "Pupilos" as the long list (a small muted label, then one row per pupil in shelf order, each a link to the pupil's screen); then, under a hairline, "Ajustes" and "Como funciona", and a quiet text link, "Privacidade", to `/settings/privacy`, with two 36px `icon` buttons at the right end of its row (`components/shell/Corner`): the moon, or the sun in the dark theme, which sets the theme preference to dark or light, and the flag of the language in use, which switches to the other one and is named in the language it leads to. The theme glyph is drawn at 22px so it spans the 20px width of the flag beside it; the flag is a 20×14 inline SVG with a 3px radius and a `--border` outline, its national colours the only fixed colours in the interface. In the rail they stack under "Como funciona"; under 900px they sit at the end of the Pupilos sheet. Only the pupils group scrolls. A row is 40px tall with its drawing at 32px in a 24px box and 12px to its label, so every icon and label keeps one left edge; a pupil's row is a `ListRow`, 44px, with the pupil from the front, 24px wide, in its colour, its name on one line and the count of open doubts at the right end with a hidden label; in the phone's sheet the same rows, and the sheet closes when one leads to a new page. Rest `--muted`; hover `--hover-wash`; current `--surface` with the `--border` outline; pressed 0.98, since 0.96 moves a row this wide by almost 5px. The sidebar has 8px of side padding and every row 8px more on the left, so the icons sit 16px from the edge both open and as the 64px rail, centred in it. Collapsing or opening animates the width over `--duration-base` with `--ease-out` while the icons stay put: labels and counts fade to opacity 0 and are cut by the menu, staying in the accessibility tree as the rows' names; the brand and the "Pupilos" label fade and then take `visibility: hidden`, so the brand leaves the tab order; the footer, a row open and a column on the rail, fades out at once and back in once the width has settled. With reduced motion it changes at once.
- **Under 900px, a floating bar** of four items, Prateleira, Pupilos, Progresso and Ajustes. "Pupilos" shows the first pupil from the front and opens a bottom sheet with the pupils' rows, "Novo pupilo", "Turma", "Como funciona", "Privacidade" and the theme and language toggles; Escape, the close button or a tap outside closes it. The bar is `--space-4` from each side, 64px tall, `--radius-full`, `--surface` with the outline and `--shadow`. An item is an icon over its label in `--text-xs`; every icon takes 18px of the item, so the four labels share one baseline, and the label is at most 3.8vw, so at 140% text on a 320px phone the four stay apart (from 342px the default size is untouched); the current one sits on a `--subtle` pill. Pressed 0.96. On a pupil's screen Pupilos is the current item.

A link to the current URL has `aria-current="page"`, the menu row of its section `"true"`. A skip link, "Pular para o conteúdo", is the first focusable element and goes to `<main id="content">`. Entering another section moves focus to its `h1`; changing tab inside one does not. The shell draws nothing until the records are read, is left out on `/app` during the first run, including its remaining steps after the first fact is saved, and is hidden in print.

Each page is a `Page` (`components/shell/`): under 900px a top row with the brand and the page's action, then the header (`h1` at `--text-xl`, one optional muted line, the action at the right end from 900px up), the section's tabs, and the content, in a 720px column (960px on wide pages). Header, tabs and content rise once, 8px and `--duration-base`, 40ms apart, when the section is entered; the section's layout keeps them mounted between its tabs, so the entrance does not replay. The tabs, `Tabs`, are links in one pill: `--surface` with the outline, links `--control` tall, the current one on `--subtle`; up to 480px the links share the row with `--space-2` of side padding, so a pupil's four tabs fit at 360px; a row that still does not fit (the settings) scrolls sideways, with the current link scrolled into view on load. Line icons come from one set, `components/icons.tsx`, stroke-only on a 24 grid, used by the landing page and the app; the menu's three sections use stationery objects instead. None of these pages calls a model.

| Route | What it is | Built from |
| --- | --- | --- |
| `/settings` | "Ajustes", six sub-pages (`SubPages`): "Aparência" (`/settings`, `/settings/appearance`: theme, text size, motion), "Voz e microfone" (`/settings/voice`), "Estudo" (`/settings/study`: the study areas and "Modo desenho"), "Seus dados" (`/settings/data`: one line of what stays in this browser, "Exportar" per pupil, "Importar um pupilo", "Apagar tudo deste navegador" and "Como o Pupilo trata seus dados"), "Privacidade" (`/settings/privacy`: the privacy text, word for word, with export, import and "Apagar tudo" where its text names them) and "Em teste" (`/settings/dev`). The page's line is "Valem só neste navegador." Each setting is a set of round choices under a title and one line that says what it changes. The old `#aparencia`, `#voz`, `#estudo`, `#dados` and `#dev`, `/preferences` and `/privacy` lead there. | `Appearance`, `VoiceSettings`, `Study`, `DevTools` (`components/preferences/`), `YourData`, `Privacy` (`components/manage/`) |
| `/about` | "Como funciona", the help page outside Ajustes (`/settings/about` redirects here): the product in three steps, beside a pupil drawn as a stationery notebook, and "Ver a demonstração", which plays the demo again. | `HowItWorks` (`components/onboarding/`), `WatchTour` (`components/tour/`) |
| A missing page, an error | The missing page is inside the menu, on the one page container: the title "Esta página não existe", its line ("Este endereço não existe. Os seus pupilos continuam na prateleira."), then the pupil as a notebook in `--pupil-blank` at 120px and "Ir para a prateleira". The error screen stays outside the menu, in the middle of the page, with "Algo deu errado" and "Tentar de novo", since the menu itself may be what failed. Both buttons use ink, as on the first run's welcome. | `app/not-found.tsx`, `app/error.tsx`, `AppShell`, `Page`, `PupilBook` |

A pupil is one screen, `/pupils/[id]` (`PupilFrame` in `components/shell/` around `Room`), with the pupil's `data-pupil` on the content, never on the menu, and no tabs. Its header is one slim bar, one line at every width, like a chat app's title bar: the live pupil at 32px (see below), its name (`h1`, `--text-md`, semibold), `LevelMark` with its level in a `Pill`, and the topic in muted `--text-xs`, then at the right, while the voice is on, Vini's voice button (#47: a 28px disc in `--subtle`, its tap area 44px on a touch screen), "Testar" as the primary action, a notebook button with the count of facts and guesses that opens and closes the panel (`aria-expanded`), and a round "…". A click on the pupil, its name or its topic opens the notebook too (Vini's #47), a pointer shortcut beside the notebook button. Below 900px the bar keeps the pupil, the name and the actions; "Testar" is compact (`--space-4` each side), the notebook button is the icon alone with its count as a small ink badge on its corner, and the bottom bar leads back.

After the welcome the bar's pupil and the big pupil of the conversation are one live pupil, as a large title collapses into a navigation bar. It has two places and is never between them. Big, it sits at the top of the conversation over a spacer that keeps its place, as big as the welcome's pupil: its own `clamp(220px, 44vh, 380px)` or the height the log leaves it above the greeting, whichever is less, never under 96px, easing 240ms when that changes (the cards or a doubt card leave). It scrolls with the messages and is never drawn cut. When its top comes within 6px of the bar's bottom edge (the log's top) it stays there, and further scrolling shrinks it from its top centre, one pixel of height for each pixel scrolled (`--shrink`, written once a frame, a transform only), while the messages pass under it. At 80px high, about twice the slot, it flies into the bar's slot in one 420ms move with a light overshoot (`cubic-bezier(0.34, 1.4, 0.64, 1)`); 12px of scroll back up brings it out again, shrunk, with the same move, and scrolling on up grows it back until it rides with the messages. A fling past the whole shrink docks it in the same frame. With reduced motion it does not shrink: it changes place at once when its top reaches the edge. Scrolling or the jump to the newest message both set it off, so a first message leaves it big, and a long conversation opens with it in the bar. It is laid out at its big size inside the slot and scaled down, so the 3D notebook stays sharp and the hand-over has no second pupil. While big, its eyes take a poke and the 3D notebook a drag, and the wheel over it scrolls the conversation; a touch drag over the 3D notebook turns it rather than scrolling. Docked in the bar it takes nothing of its own, and a click there opens the notebook. It stays under the notebook panel and its backdrop, which sit above it (`z-index` 3 to its 2); menus and dialogs open in the top layer. The exam's stage keeps its own pupil.

The "…" menu (`PupilMenu` in `components/room/`) is the design system's `Menu`, every item with its icon: "Buscar fontes" (`travel_explore`) where search is on, a hairline, then "Renomear" (`edit`), "Personalizar" (`palette`), "Exportar" (`ios_share`), "Imprimir folha de estudo" (`print`), "Folha para o professor" (`description`), a hairline, "Arquivar" or "Desarquivar" (`archive`, `unarchive`) and "Apagar" (`delete`) in `--danger`. Escape or a click outside closes it. "Renomear" opens a dialog with the name field (16 characters), "Cancelar" and "Salvar"; "Apagar" opens one that says the notebook, conversation, exams and diploma go, that achievements that came only from this pupil go too and the title may change, and that it cannot be undone, with "Cancelar" and the `--danger` button; deleting returns to the shelf. "Personalizar" opens one dialog with a live preview of the pupil at the top, which follows every choice, then its colour, free, from the eight pupil colours, and below what the user's badges released (`lib/badges.ts`): the tab shape, glasses, extras and up to three stickers, the released items first in each group, then the locked ones at 40% opacity with a `lock` icon, focusable with `aria-disabled` and never put on the preview, each saying what earns it ("Ganhe a insígnia “…”: …", the badge's name and task from `lib/badges.ts`, `wardrobe`) on hover, on keyboard focus and, after a tap, under its group; "Salvar" keeps the colour and `wearing` on the record. Badges come from what was taught and tried, never from whether it is true.

The notebook panel opens beside the lesson by default from 1280px, closed below, without taking focus; the user opening it moves focus to it. Its tabs are "Fatos" (the context, the facts, then "Palpites" and "Fontes"), "Provas" and "Mapa". Only the selected tab mounts during study. Printing the study sheet from any open tab includes the facts and saved sources. "Provas" holds, as cards, "Ensinar de novo do zero" after a round, "Rodadas" (each exam with its kind, a bar in the pupil's colour, the score and a muted line with the day, who wrote the questions, the user's guess, and for a repetition that it does not count), "Dúvidas abertas" (each question a button that opens its doubt card, with the facts the pupil used for it), and "Perguntas dos especialistas" in four groups. It never shows an answer, an alternative or a criterion. At its end, "Diploma" is the design system's `Diploma` canvas with an optional name field, "Imprimir" (which prints the diploma alone) and "Salvar imagem", or before the top level an empty state with the pupil's `LevelMark`. An unknown id shows "Este pupilo não está neste navegador." and a way to the shelf. `?caderno=` opens the panel at a tab (`fatos`, `palpites` and `fontes` at "Fatos", `provas` and `diploma` at "Provas", `mapa`); the old `/pupils/[id]/notebook`, `/exams` and `/diploma` redirect there, and `/settings` to the screen.

The shelf (`/app`, wide) is "Prateleira", with no action in its header: a pupil is created from the greyed-out book on the shelf, "Novo pupilo" in the sidebar, or the Pupilos sheet on a phone. Then, when some pupil has an open doubt, the review card, for the pupil whose doubts came from an exam on an earlier day first, else the one with the most doubts: "Hora de revisar", the topic, "{name} voltou da prova com N dúvidas" and the primary "Revisar com {name}" to the lesson, in that pupil's tint, with the pupil as a stationery notebook (96px, 72px under 900px). Then the shelf itself, `ShelfBoard wall` with each pupil a stationery notebook standing on it and "Novo pupilo" as a pupil greyed out with a pressed "+", its label on the names' baseline; from 721px each slot shrinks from 128px down to 80px so a row of up to seven fits the page with the board's end in view, and a longer row, or a phone's 96px slots, scrolls sideways. The book opens the pupil's screen; its next step is in the lesson, not on the shelf. Each pupil's eyes follow the pointer as the live pupil's do; once the pointer has rested for 3 seconds, each looks ahead and, every 5 to 14 seconds on its own clock, glances to a random side for 1.2 to 2.4 seconds, until the pointer moves again. After 8 seconds with no pointer or key, about once every half minute one more pupil whistles, falls asleep or blinks twice (`components/shelf/acts.ts`), never the same act as another pupil at the same time; any pointer or key ends them, and with reduced motion none starts. There is no separate "Próximo passo" card: it listed the same pupils again under the shelf.

A section card, `Card` (`components/shell/`), is `--surface` with the `--border` outline on all four sides, `--radius-lg` and `--space-5` of padding (`--space-4` under 900px): an `h2` at `--text-md`, an optional count and one muted line, then the body. With `tone="pupil"` it is filled with the pupil's tint and has no outline, only for the pupil's own call to action. An empty state, `Empty`, sits on dotted paper: a 44px outlined tile with one icon, a title, one line saying what will appear and what makes it appear, and at most one action. The two paper patterns, dotted (`paper`) for empty states and ruled (`ruled`) for the notebook's lists, are global classes in `globals.css`, shared with the landing page; a screen has at most one.

### The sheet for a teacher

`/pupils/[id]/sheet` (`ResultSheet` in `components/sheet/`), linked as "Folha para o professor" from the "…" menu and the notebook panel's footer, is a sheet the student may print and hand over. Above it, one line saying the sheet leaves the browser only if printed and handed over, an optional name field (kept on the open page only, like the diploma's) and "Imprimir". The sheet: "Folha para o professor", "Pupilo: {name} · Assunto: {topic}", "Aluno: {name}" when one was typed, and the day it was made; the fixed line "O pupilo guarda o que foi ensinado, certo ou errado. Ninguém corrigiu este caderno. Leia os fatos com o aluno." on `--subtle`; a table of exams (kind, day, score, guess, who wrote the questions); the latest exam question by question with "Certo" or "Errado" and the numbers of the facts the pupil used; every taught fact with how it was taught; the open doubts; and "Folha montada no navegador do aluno. O Pupilo não verifica esta folha." It never shows a criterion, an alternative or an answer: `sheetOf` picks each field, and a test feeds it a record with those fields and checks none comes out. On a narrow screen the name, headings and table cells wrap to fit the page at the selected text size. Printed headless to PDF with 12 facts and 2 exams: one A4 page in portrait, two in landscape. "Salvar imagem" is not built.

### A class exam by link

"Turma" (`/teacher`, its own page in the menu, `ClassExam` in `components/teacher/`; `/settings/class` redirects here) is for a teacher: "Um link que dá as mesmas 6 perguntas a todos que abrirem.", a topic field and "Criar a prova", which seals one exam through the answer-key route; then a card "Link da prova de {topic}" with the link in a read-only field, "Copiar link", and muted lines saying that round 1 is the same for everyone and later rounds differ, that the expected answers stay sealed, that the link opens only on the deployment that sealed it, that the questions are not shown here, that nothing comes back to the teacher through the link, and who wrote the questions (the team, or a model of AI that nobody reviewed). If the browser cannot copy the link, Pupilo selects the full address and shows "Copie o link manualmente". A failure keeps the topic in the field and turns the button into "Tentar de novo". The link opens `/class` (`ClassJoin`), outside the menu and with no first run: the topic as the title, "Prova da turma: as mesmas 6 perguntas para todos que abriram o link.", what the link brings, that the topic came from the link, a name field and "Começar", which creates the pupil with that exam and opens its lesson. Opening another invite in the same tab updates the form to the current link. A fragment that is not a class link gets "Este link de prova está incompleto." The links of the three hand-written round-1 exams measured 1,484 to 1,886 characters, too long for a QR code.

The sub-pages of "Ajustes" share one page titled "Ajustes". The old `/preferences` and `/privacy` redirect to them.

"Progresso" is four sub-pages (`SubPages`): "Visão geral" (`/progress`, `/progress/overview`; on a phone `/progress` is this overview with the rows of the other sub-pages after it; "Perguntas respondidas" and "Dias com aula" side by side from 520px of page, and in "Em números" each drawing in a 32px box on its bottom edge so the numbers share one line), "Conquistas" (`/progress/achievements`), "Níveis e título" (`/progress/levels`) and "Como você ensina" (`/progress/teaching`, how the facts came and the areas). `/me` and the old `#professor`, `#conquistas` and `#niveis` lead there. Each is a `Section`; a count inside a card is `--text-lg` with tabular figures, and no card holds a filled block. "Visão geral" opens with the title in a surface card: the steps drawing, "Seu título" and the name, the next title with what it takes (`goal` in `TITLES`, a step still to take), and the four titles as one bar in four parts, filled in `--primary` up to the current one, named in ink (`aria-current="step"`). Under it, the section "Conquistas": the earned medals (`Badge`, highest tier first, up to six) and the three nearest to earn, as paper cut-outs with their arc when started; then "Insígnias": the earned badges as cards on `--surface` and the next of each task (a silver waits for its bronze), up to three, outlined and muted, each with its tier `Pill`, what earns it and the item it releases; each section has "Ver todas" to its sub-page. With no pupil of the user's own, the card names "Seu primeiro título", fills no part of the bar and has the one call "Ensinar um pupilo"; one muted line says nothing is earned yet and these are the first goals; the counts are left out, so no zero is shown as progress. "Níveis e título" holds "Títulos", the ladder with the user's in ink and marked "· seu título", and "Níveis dos pupilos". "Visão geral" is the user as a teacher, as section cards:

| Part | What it shows | Notes |
| --- | --- | --- |
| "Você como professor" | The user across their own pupils, in this order. "Perguntas respondidas": how many of the pupil's "por quê" and "como" questions the user answered with a new fact, as "N de M" with a bar, in a `--subtle` card. Six tiles: facts taught, topics, exams taken, open doubts, facts corrected, doubts resolved. How the facts reached the notebook (spoken, typed, pasted) with `OriginMark`, a bar and a count. Facts and exams per study area, as a table, when areas were chosen. Days with a lesson that noted a fact, as a count and a strip of the last four weeks from Monday. | Each item has one muted line saying what it counts. Zero values read as zeros. The strip is `aria-hidden`, and a visually hidden list names the days. Old records with no days are left out of that count, with one line saying so. It opens with the user's title, from the levels their pupils reached, as the heading of its first section. No streak or ranking, and nothing counts days in a row; the goals are the medals and badges still to earn, and the points are the badges' own. |

The cards are, in order, after the badges: "Perguntas respondidas" and "Dias com aula", side by side from 840px of content; the six tiles in a card "Em números"; "Falado, digitado ou colado" and "Por área", side by side. "Níveis e título" lists the four titles with the current one marked (`aria-current="step"`, on `--subtle`), and the four levels, each with the pupils at it as links to their notebook pages, or "Nenhum pupilo aqui.". With no pupil, each tab is an empty state with "Criar um pupilo".

Rules:

- No page of Progresso or of a pupil shows an answer or an exam criterion. They show questions and counts.
- Everything on these pages is computed by `summarise` from what is already stored: the conversation, the notebook and the open doubts. It needs one field the record does not have yet, `corrected`, and counts it as zero until it exists.
- On the exams page, a question is "Já sabe" when the pupil got it right and never missed it, and "Aprendeu depois" when it missed it once and got it right later. When its last answer was wrong, it is "Resposta não aceita" if the pupil answered from facts in its notebook, and "Dúvidas abertas" if it had nothing to answer with.
- The privacy text in Ajustes comes from the branding draft, with each statement checked against the code: what the browser stores, what each route receives, what the logs keep, and what goes to the model provider and to the search service.

Checked on the development server with a headless browser, at 1280px and 390px, with invented pupils: no horizontal overflow and no console error on the three routes, the empty state, and the delete confirmation.

## The knowledge map and the origin mark

Presentational pieces, driven by props. Neither calls a route or reads the browser's storage.

| Component | File | Props | What it shows |
| --- | --- | --- | --- |
| `FactMap` | `components/map/FactMap.tsx` | `map: KnowledgeMap` (from `lib/map.ts`), `fresh?: number[]`, `selected` and `select` for the entry shown | The notebook as numbered nodes with lines between them, the selected entry's text under the map, and a legend. |
| `OriginMark` | `components/voice/OriginMark.tsx` | `how: Origin`, `label?: boolean` | A 16px mark for spoken, typed or pasted. Without `label` the word is the icon's accessible name. |

The map:

- A node shows the entry's number, not its text: a sentence does not fit in a node at 375px. Selecting a node writes the text under the map, with how it was taught and, for each shared term, the facts that share it. Every node is a button whose accessible name carries the full text.
- A node's place comes from its own number, on a sunflower spiral (`components/map/layout.ts`). Teaching or removing a fact moves no other node. The spiral is sized for 8, 14, 20, 30 or 40 entries, so the map only rescales when the highest number crosses one of those.
- Node size follows the field's width, with a cap of 44, 38, 34, 30 and 26px at the five sizes. Below the cap it is a share of the width, so nodes never touch in a narrow panel. These nodes are under the 44px target on purpose: the notebook list is the full-size way to read the same entries.
- Treatments: a taught fact is a filled circle in `--section-facts`; a spoken fact has a second ring; a pasted fact has square corners; a guess is filled in `--section-guesses` and joined to its source facts by a thicker line of the same colour; an open exam question is a dashed "?" on the rim.
- An open question has no line to any fact. A line from a question to the facts that answer it would be a hint about the exam.
- The map ignores function words in the selected language and matches shared terms using that language's word roots. The “Tudo ligado” achievement counts the same connections.
- When the map has more than two lines per entry, the lines between facts rest at 20% opacity, and selecting a node draws its own lines in ink.
- A node in `fresh` enters with opacity and a 0.9 scale over `--duration-base`, and its lines fade in after it. Under reduced motion nothing animates.

Checked with a headless browser on a static build of the components (bundled with esbuild, not by Next): a map of 3 facts and one of 28 facts, 2 guesses and 2 open questions, at 375px and 1280px, with no horizontal overflow; and a full map of 46 entries in fields of 280px and 343px, with 6.6px and 8.2px between the two closest nodes. Wired into the notebook modal and `/me`, it was checked again on the development server at 375px and 1100px with a 4-fact and a 28-fact notebook. Not checked: a screen reader and a touch device.

## Motion

These rules cover the interface. How the pupil blinks, breathes, hops and changes expression is defined in the character document.

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | 150ms | Hover and press. |
| `--duration-base` | 240ms | Something entering; a notebook rising on hover. |
| `--ease-out`, `--ease`, `--ease-bounce` | `cubic-bezier(0.23, 1, 0.32, 1)` | Every transition. It starts fast, so the interface answers at once. |

Rules:

- A page change inside the menu (Vini's #3): `app/(app)/template.tsx` wraps each page in React's `ViewTransition`, so the page that leaves fades out over `--duration-fast` and the next one fades in over `--duration-base`, never both at once. The menu stays still. The system’s reduced-motion setting or “Reduzir” in the app turns off both fades. The browser's back button changes the page at once, as Next runs no view transition for it.

- Only `transform` properties, `opacity` and background colour are animated.
- An overlay enters with a fade and a short move. Nothing enters from scale 0, and nothing uses ease-in.
- Hover styles apply only where a mouse exists (`hover: hover` and `pointer: fine`), so a tap does not leave a control looking hovered.
- With `prefers-reduced-motion`, movement and scaling are removed. Colour changes stay.

## Accessibility

- Text meets 4.5:1 in every pairing listed under Contrast. The two exceptions for non-text marks are stated there.
- Buttons and fields are 44px tall, on phones and on desktop. The two smaller controls, the swatch and the chip, are described under Components.
- Focus is always visible and always the same: a 2px ink ring.
- Nothing is conveyed by colour alone. A selected swatch changes shape and has `aria-pressed`, a verdict has its word, a section has its name.
- The character's drawing has no accessible name. The pupil's state is described in text next to it, as the character document requires.
- An error is announced with `role="alert"`. The conversation is a polite live region.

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

Load was measured on the production build (`next build`, `next start`), at 375px, with the network held to 1.6 Mbit/s and 150 ms and the processor slowed four times, three runs each: on the shelf the first pupil name appears at 3.0 s, with its image in the same frame; in the lesson the text appears at 2.3 s and the 3D pupil at 3.0 s. The page transfers 282 KB of script. The pupil's loading was left as it is. Splitting the 3D scene out of the first script would bring the text earlier and was not tried. The 3D pupil has since been replaced by the SVG drawing and three.js removed; these numbers were not measured again.

Not checked: a real phone, Safari, a screen reader, dictation with a microphone, and the lesson with the settings card mounted.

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
| Bubble radius 20px, tail 6px | `--radius-lg` on every corner, with the messages-app tail on the last of a run. |
| Markers 10px in the drawer, 8px in the note chip | 8px in both. |
| Press `scale: .97` | `scale: 0.96`. |
| `.exam` with `--right`, `--wrong` | `.stage` with `--success`, `--danger`. |
| Verdict text `#17171a` | `var(--page)`, so the same class works on a light screen. |
| Room tint and note chip mixed inline | `--pupil-tint`, one value for both. |
| `--pupil` and `--on-pupil` set inline from a table in the script | `data-pupil="blue"`; the values are in the token file. |
| Section colours taken from `PupilNotebook.SECTIONS` | `--section-*` tokens. |
| Swatch with a white border and a ring at rest | No ring at rest; touch area extended to 44px. |
| `×` and `+` typed as text | Icons from the one icon set. |
| Hover styles on every device | Only where a mouse exists. |
| Reduced motion removes every transition | Movement and scale are removed; colour changes stay. "Reduzir" on the preferences page sets `data-motion="reduce"` on the root, which stops every CSS animation and transition, and the 3D pupil, the room's greeting and the notebook's scroll check it beside the system setting (`reducedMotion` in `lib/preferences.ts`). The 3D pupil pauses rendering offscreen. With reduced motion it draws a static frame when its appearance changes. |
| The composer is a one-line input | It grows upward with the text. |
| No error state | Notice. |

## Open

- Colour values and the type family wait for the brand definition.
- On the shelf, the notebooks stand slightly above the board. That comes from the camera and the slot height in the prototype, not from a token.
- The application's composer is still a one-line field; growing upward with the text is not built yet.
- Where component styles live in the application is for its structure to decide.

## Left out on purpose

- A dark theme for the whole application.
- A second layer of primitive tokens under the semantic ones. With five screens, it would add names without adding choices.
- Components no screen uses: toggles, segmented controls, tooltips. The menu's rail, 64px wide, shows only the rows' icons 16px from its edge, each row keeping its name for a screen reader while its label fades; it has no tooltips, so on the rail pupils are told apart by their colour and their tabs.
- Utility classes, CSS-in-JS and a component library.
