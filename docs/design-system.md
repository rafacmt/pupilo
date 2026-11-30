# Design system

Pupilo's interface is built from one file of design tokens, one file of shared styles and a small set of components. This document lists them, gives the rule for using each, and records what was measured and what was left out.

The tokens are in [`app/tokens.css`](../app/tokens.css), which `app/globals.css` imports once. `globals.css` also holds the pieces every screen shares: the buttons, the field, the notice, the empty state, the skeleton, the tooltip and the dialog. The screens this system serves are the ones in [`prototypes/pupil-flow`](../prototypes/pupil-flow). The character is not part of this system: [pupil-character.md](pupil-character.md) is its contract and wins wherever the two meet.

## Status

The structure, the names and the rules are settled. The values follow the owner's design rules, which give each rule a code (R01, R12 and so on); a code in this document names the rule a decision comes from. The cover colours of the pupils are provisional until the brand is defined. The places where the project departs from a rule are listed in [AGENTS.md](../AGENTS.md#interface-rules).

The application's screens are in `components/`, built from the flow prototype with these tokens. The prototype predates some of them; the differences are listed under [Differences from the flow prototype](#differences-from-the-flow-prototype).

## Principles

1. **The interface is neutral. The only colour on a screen is the pupil's.** Each pupil is a notebook with one cover colour. Outside the pupil, colour appears in four places only: right and wrong in the exam, the four small section markers of the notebook, a dot beside each examiner's name, and an error notice.
2. **One layer of tokens, named by role.** A token says what it is for (`--muted`, `--surface`, `--shelf`), not what it looks like. No token has two meanings.
3. **Components hold no raw values of a kind a token covers.** Colour, type size, weight, spacing, radius, shadow and duration always come from a token. A size that belongs to one component, such as a 128px shelf slot or a 36px swatch, stays in that component. Every measurement is a multiple of 4.
4. **Space separates, lines do not.** There are no dividers. The system has one outline, black at 10%, drawn inside the element it outlines.
5. **Theming is done by scope, not by variants.** A screen takes a pupil's colour when `data-pupil` is set on it. Components do not know which scope they are in.

## Colour

### Interface

Outlines, quiet fills, support text and hover are black or the ink at a low opacity over whatever is behind them, never a solid grey, so they work on any background (R07). The neutrals have no colour cast (R48).

There is a light and a dark theme. Each colour token is `light-dark(light, dark)`, so it follows the root's `color-scheme`: the system's by default, or the theme chosen on the preferences page, which sets `data-theme` on the root (R30). The table gives the light value, then the dark one.

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#1c1c1c`, `#ececec` | Main text, headings, the focus ring. |
| `--muted` | the ink at 64% | Support text, labels, placeholders. |
| `--disabled` | the ink at 44% | A step of the trail that has not started. A disabled control does not use it: see [Components](#components). |
| `--on-ink` | `#fff`, `#1c1c1c` | Text on the ink, where a scope sets `--primary` back to the ink. |
| `--page` | `#fafafa`, `#141414` | Screen background. |
| `--surface` | `#fff`, `#1f1f1f` | Dialogs, cards, fields, the user's bubble, round and pill buttons. |
| `--subtle` | black at 4%, white at 4% | A surface inside another surface: the preview stage, the footer of a card, a total. |
| `--fill` | black at 6%, white at 8% | The quiet button, the mark of an empty state, a skeleton, the fill of a disabled control. |
| `--border` | black at 10%, white at 12% | The one outline. |
| `--page-dim` | `#efefef`, `#0c0c0c` | Room background while an exam runs inside the conversation. |
| `--scrim` | black at 40%, at 60% | Behind a dialog. It darkens and never blurs (R11). |
| `--primary` | `var(--ink)` | Fill of the main button. Inside a `data-pupil` scope it is the pupil colour. |
| `--on-primary` | `var(--on-ink)` | Text on `--primary`. |
| `--success` | `#1f6e43`, `#5fcf8f` | A right answer: its progress step and its verdict. |
| `--danger`, `--danger-soft` | `#a83818`, `#fde6dc`; `#ff7a55`, `#3a1d14` | A wrong answer; the text and background of an error notice; the text of a destructive action. |
| `--shelf`, `--shelf-edge` | `#e5e5e5`, `#d4d4d4`; `#262626`, `#333` | The board of the shelf; its lower edge and the dashed empty slot. |
| `--shadow-overlay` | `0 12px 32px` black at 8%, `0 1px 4px` black at 4%; at 40% and 20% in the dark theme | Under a layer that floats: a dialog, a menu, a notice that floats, a tooltip. Nothing else has a shadow (R09). |

`--subtle`, `--fill` and `--border` are translucent. Where an opaque colour is needed, such as a sticky footer that content scrolls behind, the surface or the page is used.

### Pupil colours

Eight cover colours, one token each. A scope picks one with `data-pupil="blue"`, which sets `--pupil` and `--on-pupil` and points `--primary` at them. `--pupil-tint` is derived in CSS as 16% of the pupil colour over the page.

| Token | Value | Text on it |
| --- | --- | --- |
| `--pupil-yellow` | `#ffc22e` | ink |
| `--pupil-orange` | `#ff6a1f` | ink |
| `--pupil-pink` | `#f76fd3` | ink |
| `--pupil-purple` | `#8a4dff` | white |
| `--pupil-blue` | `#2f5bff` | white |
| `--pupil-cyan` | `#1cb4f5` | ink |
| `--pupil-green` | `#2fbf71` | ink (7.2:1) |
| `--pupil-red` | `#dc2f33` | white (4.7:1) |

Rules:

- The pupil colour fills the main button and the send button of its scope, and in the conversation the pupil's speech bubbles, with `--on-pupil` text. Nothing else on the screen takes it (R95). The counter of a question card is neutral.
- The tint is used for a marked row of a question card and the review card.
- The pupil colour is never a text colour and never signals a status. The red and green covers share a hue with `--danger` and `--success`, so in their scope the main button is close in colour to a verdict: a verdict always carries its word, and the two were not checked side by side on a screen.
- `--on-pupil` is a literal ink value, not `var(--ink)`.

### Notebook sections

| Token | Value | Section |
| --- | --- | --- |
| `--section-facts` | `#7cc6f0` | What the user taught. |
| `--section-guesses` | `#a892f5` | What the pupil concluded, each with the facts it came from. |
| `--section-doubts` | `#ffcc40` | Questions failed in the last exam. |
| `--section-exam` | `#5fd3a0` | The last exam. |

These are the colours of the four tabs on the character, and they are the same for every pupil. In the interface they appear only as a detail of each notebook panel (its top edge), as the nodes of the map and as the marker of a group of questions. The name carries the meaning; the marker links it to the tab. The character should read these four values from the token file, so the two cannot drift apart.

On the character, each tab has a thin edge in a darker shade of its own colour. Without it a tab can be lost on a cover of the same colour family: measured contrast between cover and tab is 1.1 for yellow and doubts, 1.3 for cyan and facts, 1.3 for green and exam, and 1.8 for purple and guesses. Changing the cover colours would not solve it, because five of the eight share a hue with some tab. Lighter tab colours were tried and rejected: they fade on the yellow cover (1.0 to 1.3) and as markers on a white surface (1.2 to 1.6). The edge belongs to the character and is not a token; it is derived from the tab's colour, as the cover's pressed details are derived from the cover.

### Examiners

| Token | Value | Examiner |
| --- | --- | --- |
| `--examiner-1` | `#4f8f8b` | Professora Exata |
| `--examiner-2` | `#8d6aa8` | Seu Porquê |
| `--examiner-3` | `#a8853f` | Tia Exemplo |

The order is the order of `EXAMINERS` in `lib/core/exam.ts`. Each value is used only as an 8px dot beside the examiner's name. The three are muted on purpose, so the pupil stays the only saturated colour on the screen. The name carries the meaning; the dot helps tell three people apart at a glance.

### Medal

| Token | Value | Use |
| --- | --- | --- |
| `--medal-light` | `#fff1b8` | The highlight on the face of an earned badge. |
| `--medal` | `#f2b632` | Its face. |
| `--medal-shade` | `#9a6410` | Its edge and the mark pressed on it. |
| `--silver-light`, `--silver`, `--silver-shade` | `#f6f8fb`, `#b7bfcc`, `#68707e` | The same three for a silver badge. |
| `--bronze-light`, `--bronze`, `--bronze-shade` | `#f4c9a0`, `#cd7f3c`, `#7c4416` | The same three for a bronze badge. |

A badge is a medal (`components/badge/`): a hexagonal prism, made of two faces and the six strips between them, with a raised rim and the badge's mark pressed on both faces. It is in the metal of its level, bronze, silver or gold, and gold when the badge has no level. It turns once every 6 s and a band of light crosses its front on each turn; with reduced motion it stands still, turned a little so its edge shows. A badge not earned is not a medal yet: only a flat hexagon in `--fill`, with no mark. The three metals are used nowhere else. In the grid a badge with a level names it under its title.

### Contrast

Ratios are WCAG 2 contrast ratios computed from the token values, with each translucent colour first blended over the background it sits on. Text needs 4.5:1.

`app/tokens.test.ts` reads `tokens.css` and checks the text pairs below in both themes, except the tint, the verdicts and the section colours. It checks the tokens only: a screen rule that overrides a token's colour, as the shelf's link colour once did on the "Novo Pupilo" button, is not caught by it.

| Pair | Ratio |
| --- | --- |
| ink on page, on surface | 16.3, 17.0 |
| muted on page, on surface | 5.0, 5.1 |
| muted on `--subtle` over the surface, on `--fill` over the page | 4.9, 4.8 |
| muted on the shelf board, on `--danger-soft` | 4.7, 4.8 |
| ink on the blue tint; muted on the blue tint | 13.0, 4.6 |
| button label on each pupil colour | 4.6 (white on purple) to 10.6 (ink on yellow) |
| verdict text on success, on danger | 6.0, 6.2 |
| danger on danger-soft, on surface | 5.4, 6.5 |
| ink on a section colour | 6.6 (guesses) to 11.3 (doubts) |

Below the 3:1 guideline for non-text marks, on purpose:

- The outline of a white control on the page (`--border`, 1.3). The control is found by its label, its placeholder or its icon, and focus draws a 2px ink ring.
- The section markers on a white surface (1.5 to 2.6). They are never the only carrier of meaning.
- `--disabled` text (2.6 to 2.8) and a disabled control at 40% opacity. Neither can be acted on.

The tint was computed for blue only, in sRGB; the browser mixes it in OKLCH, so the value on screen can differ slightly.

## Type

One family, six sizes, three weights. Every size has its own line height, and both are multiples of 4 at the browser's default text size. Sizes are in `rem`, so the text follows the size the user set in the browser (R46).

| Token | Size / line height | Use |
| --- | --- | --- |
| `--font` | Inter, loaded by `next/font` in `app/layout.tsx`, then the system font stack | Everything. |
| `--text-display`, `--lh-display` | 40/40, and 64/64 from 560px wide | The exam score. |
| `--text-xl`, `--lh-xl` | 26/32 | Screen titles (`h1`). |
| `--text-lg`, `--lh-lg` | 22/28 | The product name, dialog and section titles (`h2`), the pupil's name. |
| `--text-speech`, `--lh-speech` | 18/24 | What the pupil says, and an exam question. |
| `--text-md`, `--lh-md` | 16/24 | Body, fields, buttons, the user's bubble, card titles (`h3`). The default. |
| `--text-xs`, `--lh-xs` | 14/20 | Labels, support text, chips. |
| `--text-2xs`, `--lh-2xs` | 12/16 | The knowledge map's legend only. Nothing else is smaller than 14. |
| `--weight-regular`, `--weight-medium`, `--weight-semibold` | 400, 500, 600 | Text; buttons and labels; headings and `b`. |
| `--tracking-title`, `--tracking-display` | -0.25px, -0.5px | Headings; the score. |

Rules:

- Wherever a size token is set, its line-height token is set with it.
- `h1`, `h2`, `h3` and `b` are sized and weighted in `globals.css`. A component restyles one only where it differs.
- Titles, buttons, tabs and section labels are in Title Case with the Portuguese convention: articles, short prepositions and conjunctions stay in lowercase ("Tentar de Novo", "O Que Fica no Seu Navegador"). Sentences are not.
- Titles and paragraphs use `text-wrap: pretty`. Centered text uses `text-wrap: balance` and is at most two lines; longer text aligns to the start.
- Field text is 16px so that phones do not zoom on focus. Weight never changes on hover or selection, because that would shift the layout. Numbers that change use tabular figures, and a count is written one way everywhere: "3 de 6".

The text size slider on the preferences page has five positions: 100, 110, 120, 130 and 140% (`TEXT_SIZES` in `lib/preferences.ts`). Above 100%, `:root[data-text]` in `tokens.css` sets the root font size to that percentage of the browser's own, so every size and line height above grows together and keeps its ratio. Spacing and control heights are in px and do not grow.

## Space, size and radius

| Token | Value | Typical use |
| --- | --- | --- |
| `--space-1` | 4px | Between a label and its field; between the lines under the character. |
| `--space-2` | 8px | Between two buttons; between chips. |
| `--space-3` | 12px | Between related things in a container padded 24; field and notice padding. |
| `--space-4` | 16px | Side padding of a screen; between turns of the conversation. |
| `--space-5` | 24px | Dialog and card padding; between unrelated things in them. |
| `--space-6` | 32px | Between the blocks of a screen. |
| `--space-7` | 48px | The top of a screen; an empty state. |
| `--control` | 44px | Height of every button; the minimum touch target. |
| `--field` | 48px | Height of a text field: 16/24 text with 12 of padding on every side. |
| `--page-width` | 680px | The column of the first run, the classroom and every page in `PageShell`, top bar included. |
| `--page-gutter` | 16px, 24px from 560px | The space at the sides of that column. |
| `--radius-xs` | 4px | The tail corner of the bubble; the lower corners of the shelf. |
| `--radius-sm` | 8px | The smallest radius of anything nested; a tooltip. |
| `--radius-md` | 12px | Fields, the preview stage, notices, shelf slots. |
| `--radius-lg` | 24px | Dialogs, cards, the bubble. |
| `--radius-full` | 999px | Buttons, chips, swatches, progress steps. |

Rules:

- Space tokens are for padding, gap and margin only. They are not used as a radius or as the size of a thing.
- Distances come from the padding of the container: related things sit at half of it, unrelated things at the whole of it, and nothing sits further apart than that (R04, R49, R125). A label is 4px from its field whatever the padding.
- A card, a notice, a bubble and a field have the same padding on all four sides (R03).
- A nested corner is concentric: inner radius = outer radius − the padding between them, and never under 8 (R06). The composer's radius is computed that way, as half the control height plus its padding (22 + 8 = 30), so the round send button nests exactly in the corner.
- An outline is 1px or 2px and is drawn inside the element (`box-shadow: inset`), so it adds nothing to its size (R08).

## Components

The pieces every screen shares are global classes in `app/globals.css`. A component's own styles are in its CSS module.

| Component | What it is | Variants and states |
| --- | --- | --- |
| Button (`.primary`, `.quiet`, `.danger`) | 44px tall, pill shape, 14/20 semibold label in Title Case, verb and object in one to three words, on one line. | Primary (the accent fill), quiet (`--fill`), danger (red text, no fill: a destructive action or the action of a notice). Hover, pressed, focus, disabled, waiting. |
| Round button (`.round`, `.close`) | A 44px circle with one 20px icon, an accessible name and a tooltip. | Outlined on the surface, bare (`.close`), send (the accent fill). Hover, pressed, focus, disabled. Every back button is the outlined one with the same arrow, `BackArrow` in `PageShell.tsx`: in the pages, the classroom and the first run. |
| Pill button | A label and a counter, such as "Caderno 4". | Hover, pressed, focus. |
| Field (`.field`, `.label`, `.input`) | A label 4px above a 48px input. A `textarea` with `.input` starts at one line and grows with the text. | Empty, filled, focus (a 2px ink ring inside its edge). |
| Chip | A suggestion that fills a field. 28px tall, with a 44px touch area on a touch screen. | Hover, pressed, focus. |
| Colour swatch | Picks the cover colour. A 32px button with `aria-pressed`, named by its colour, with a 44px touch area. | Default, selected (an ink ring), focus. |
| Option card | A radio button and its text as one pressable card. | Default, checked (a 2px ink outline inside the card), hover, focus. |
| Shelf | A row of slots on a board, with a label under each. The pupils blink, their eyes and mouths follow the mouse, and now and then one whistles, sleeps or, with an open doubt, shows the `doubt` thought bubble, never two the same at once; with reduced motion they are still. | Slot with a notebook (brightens on hover), empty slot (dashed), loading (a skeleton). With no pupil the shelf is not shown: the first run takes its place. Pupils archived from "Seu Conhecimento" leave this shelf, and the cover flow, for a second shelf headed "Arquivados" below it, shown only when one exists. There each lies on its side: a 32px spine in its cover colour with its name in `--on-pupil` at 40% opacity, written up the spine. A click on a spine turns that pupil to show its cover over 240 ms, with its label and a "Desarquivar" button under it, which puts it back on the main shelf; one is shown at a time, and a second click hides it. |
| Cover flow ("Dev Tools") | The shelf when "Prateleira em Cover Flow" is on in "Preferências". The pupils stand in one row on a board with a top and a front edge. The selected pupil faces the user, with its label in ink. The others' labels are in `--muted` on a touch screen, each as wide as the step between two notebooks, and hidden on a phone and wherever that step is under 96px. With a mouse every label is in ink, and while the pointer is on a notebook the other labels fade to 50% opacity. The others turn toward it, the 3D notebook drawn again at the angle of its place, more the further away, to about 57 degrees three places away. A turn eases out over 420 ms; every frame draws the 3D notebook again at the exact angle into its own canvas, from the one hidden scene the stills use, so the turn has no steps. On a wide window every notebook stays where it stands, spread to fit the board (the row scrolls only when a step would be under 35% of a slot), and only turns: the pupil under the pointer or with the focus, at first the middle one, is selected; a click opens it, and on a touch screen the first tap selects. On a phone (720px wide or less) the selected pupil is the one in the middle: the row slides and snaps, the middle notebook comes forward with room on each side, a tap on another brings it to the middle and a tap on the middle one opens it; the board runs to both edges of the window, with no ends. The pupils blink, follow the mouse with their eyes and mouths, and now and then whistle, sleep or wonder, as on the shelf; a turn keeps the face a pupil has. There is no "Novo Pupilo" slot: the button in the top bar creates a pupil. Archived pupils stand on a second board of the same kind, "Arquivados": each is the 3D notebook turned to show its spine with a little of its cover, as thick as the same notebook on the shelf above, with its name centred on the spine in `--on-pupil` at 40% opacity, smaller on a thin spine. A click turns that notebook to face the user over 420 ms, as the cover flow turns, with its label and "Desarquivar" under it. On a phone this board keeps a 128px slot. | Selected, beside it, thinking. With reduced motion the notebooks turn and grow without a transition, and no bubble shows. |
| Dialog | A surface above the screen, always the native `dialog` element opened by `useDialog`: the notebook, the source search, the drawing sheet and the list of shortcuts. | Closed, open, closing. It closes with its X, Esc and a click outside, and plays its exit first. On a phone (480px wide or less) the notebook is a sheet that rises from the bottom edge, with a grabber on top; pulled down by its header past a quarter of its height, or quickly, it closes, and otherwise it springs back. On a phone the drawing sheet rises and closes the same way, and its paper fills it, so the attached drawing keeps the paper's shape, taller than wide. Closed without sending, the drawing sheet opens again with the strokes it had; sending the message clears them. |
| Menu | The secondary actions of an item behind a "⋯" button: frosted glass, 44px items. | Closed, open. It closes on a click outside, Esc, a choice, and when its button scrolls away. |
| Conversation | The pupil's speech in a bubble of its tinted cover colour (`--pupil-tint`, ink text) on its side, the user's bubble, and the neutral `--fill` chip that says a fact was noted, centred, with the `book_ribbon` icon in the colour of the notebook column it names (`--section-facts`, `--section-guesses`, or half of each). A centred pill names the day ("Hoje", "Ontem", "12 de novembro") before the first message of each day, with twice the gap between messages above it; messages saved before dates were kept have none. The note chip sits half that gap above the reply it belongs to; pressing it opens the notebook on the facts and guesses it names, lit up as a fact reached from a guess is, with a 44px touch area on a touch screen. Bubbles in a row from the same side are one turn: they sit 4px apart, and only the last keeps the tail corner. The text in both bubbles is trimmed to its capitals and baseline, so the padding reads the same on all four sides. The pupil's name, the "Aprendendo {topic}" line and the pupil itself open the notebook; a drag still turns the pupil. The voice button beside the name is a 28px disc in solid `--fill`, with a 44px touch area on a touch screen. On a phone the top bar has no "Caderno" button and no voice button: the voice and print buttons sit under the notebook's title. An empty conversation is the pupil's greeting under the large pupil; the first message moves the greeting up to the top of the log. Folded to its smallest beside a doubt card, or while the conversation is scrolled away from its top, the pupil rises into the top bar; back at the top of the conversation it grows to full size again, with a transition. A top reached only because the taller compact conversation fits everything keeps it folded, so it does not flicker between the two. An info mark after "Aprendendo {topic}" holds, in its tooltip, that the pupil learns only what the user explains in their own words. | Speech, bubble, note chip. |
| Composer | The field for teaching, with the send button inside. Enter sends and Shift+Enter starts a line. It sits with the cards above it in a bar that floats over the conversation: the bar is a low-opacity gradient to the page colour and the field is translucent and blurred, and the conversation keeps padding under it the bar's height, so its newest message rests above the bar. Scrolled up more than half a screen, a round button with a down arrow above the bar goes back to the newest message. | Empty (the button listens), one line, several lines: it grows upward and the button stays on the last line. During an exam it is off and a status line above it says why. With "Modo Desenho" on in "Preferências", a stylus button opens the drawing sheet; an attached drawing sits inside the field, above the text, as a thumbnail with a small round button on its corner that removes it, and is sent with the next message, which needs text: the field asks "Explique o desenho para {name}…". When the look step finds a part the text did not explain, the pupil's last line is a crop of that part in its bubble with "O que é isto aqui?". |
| Notebook | A centered dialog: a still of the pupil, the title and counts, a row of named tabs, and one panel per section side by side, the next one cut at the edge. Each panel has its section colour on its top edge and a list with the number in a narrow column. | Panel in focus, neighbour, empty section. On a phone one panel fills the width, and the tab row scrolls sideways. |
| Notice (`.notice`) | Something went wrong and the user can act on it: the text and a "Tentar de Novo" action. | Error. |
| Notice that floats | What just happened, with its undo: "Pupilo apagado" and "Desfazer". It leaves on its own after about 8 seconds. An import shows it with no action: "Pupilo importado", or why the file was not read. So does "Arquivar", saying where the pupil went. | One at a time. |
| Empty state (`.empty`, `.empty-mark`) | A mark in a 64px circle, a title, one line and the action. Also the pages for an unknown address, a missing pupil and a screen that failed to draw. | One. |
| Skeleton (`.skeleton`) | Blocks in the shape of the screen while the browser storage is read. | One. |
| Tooltip (`data-tip`) | The full text of something cut short, or the name of an icon button. Frosted glass. Above and centred; `data-tip-place` opens it `below` or lines it up with the button's `start` or `end` where it would leave the screen or a container that clips. | Hidden, shown after 400ms on hover or keyboard focus. |

A disabled control keeps its shape, loses its colour (`--fill` and ink) and drops to 40% opacity (R108). A waiting button keeps its label's width and shows a spinner in its place (R17).

Notes that are easy to get wrong:

- The accent fills at most two things on a screen. In the classroom they are "Testar" and the send button; any other main button there ("Nova Rodada", "Continuar", "Tentar de Novo") is ink.
- In the conversation the pupil's speech sits in a bubble of its tinted cover colour (`--pupil-tint`, ink text) and is larger than body text (`--text-speech`). The trail while it thinks has no bubble and goes away with the reply; a finished reply shows no steps.
- A verdict always carries its word ("Certo", "Errado"), not only its colour. The current exam step is shown by brightness, not by hue.
- Notebook entries are 12px apart and have no dividers. On a touch screen they are 20px apart, so the touch areas of two pressable entries do not overlap.
- A placeholder says what to write ("Um nome curto", "Um assunto que você estuda"), never an example value.
- An empty section says what is missing in one short sentence ("Nenhuma fonte guardada."). Interface text never describes the screen or teaches a gesture (R87).
- Deleting a pupil asks nothing. It removes the pupil and shows the notice with "Desfazer".
- Icons are one set, Material Symbols Rounded at weight 400, outlined except the microphone, which is solid, drawn in the text colour, at 16, 20 or 32px. `Icon` in `components/icon/Icon.tsx` holds the paths of the icons in use; a new one is copied there from the set. The note chip draws `library_add` as a mask in CSS. No text glyph is used as an icon.
- The keys the classroom answers to are listed in a dialog that opens with `?`.

## The exam in the conversation

The exam can also run as messages in the classroom, where the user watches the pupil read each question, look through its notebook and answer. These five components draw it. They are in `components/exam/`, each with its own CSS module. They take props only: they fetch nothing and hold no state, and the caller binds any keyboard shortcut.

One rule comes from the product and the components do not enforce it, so the caller must: the alternatives of a question are facts from the user's own notebook, plus "Não sei". They are never answers written by the application.

| Component | What it is | Props | States |
| --- | --- | --- | --- |
| `QuestionCard` | An exam question as a message. Nothing in it is pressable. | `step`, `total`, `examiner`, `tone`, `question`, `alternatives` (`{ fact, text }[]`, up to four), `scanning?`, `marked?`, `answer?`, `verdict?` (`'right'`, `'wrong'`, `'learned'`) | Reading (nothing set), scanning (`scanning` is the row being looked at), marked (`marked` holds one or two rows), answered (`answer`), graded (`verdict`). With no alternatives it says the notebook has nothing on the question. |
| `ResultCard` | The end of the exam: the score, one mark per question, and three lists of questions: what the pupil knows, what it answered without being accepted, and what it had nothing to answer with. | `pupilName`, `results` (`boolean[]`), `known`, `rejected?`, `unknown`, `onFindSource(question)` | A list is left out when it is empty. The last two offer "Procurar uma fonte" on each question. |
| `DoubtCard` | A failed question held above the composer until the user deals with it. | `step`, `total`, `examiner`, `tone`, `question`, `answer?`, `actions` (`{ label, onSelect }[]`), `noted?`, `onRetry?`, `collapsed?`, `onToggle`, `onClose` | Open with numbered actions, noted (`noted` is the number of the fact just taught), collapsed. |
| `StepTrail` | What the pupil is doing while it thinks, one step per line. | `steps` (`{ label, state }[]`) | Step: done, active, pending. |
| `ExaminerLine` | A short line an examiner says outside an exam. | `examiner`, `tone`, `children` | One. |

Notes:

- "Não sei" is always the last row of a `QuestionCard`, at index `alternatives.length`. `scanning` and `marked` use that index for it.
- The number at the right of a row is the fact's number in the notebook, not its position in the card.
- `tone` is 1, 2 or 3: the examiner's position in `EXAMINERS`.
- A `QuestionCard` never shows the right answer. Its footer holds what the pupil said and the verdict.
- A `ResultCard` shows questions only. It has no answers and no criteria.
- The counter in the corner ("2 de 6") is neutral, on `--fill`. A count is written the same way on the result card.
- A marked row is shown three ways: the pupil's tint, a filled box with a check, and the text "(marcada)" for screen readers.
- The footer of a card is one step darker than the card (`--subtle`), with no line between them.
- `DoubtCard` shows a number beside each action. It does not listen for keys. Its "Tentar de Novo" button is ink, not the pupil colour.
- No card has a shadow. Each has the one inner outline.

Motion: the scanning highlight and the check change over `--duration-base`, the check with `--ease-bounce`. The dot of the active step fades in a 1.2 second loop. With `prefers-reduced-motion` the loop stops and the check appears without scaling.

Checked with a static page outside the repository, at 680px and 390px: no horizontal overflow, and every state above captured. The type check and the linter pass. The classroom uses them for the exam in the conversation and for the doubt cards; that flow was checked headless with the routes faked.

## The first run

With no pupil in the browser, the home screen is `FirstRun` (`components/onboarding/`) instead of the shelf: six full-screen steps in the same 680px column as every other screen (`--page-width`), one primary button fixed at the bottom. The screen is as tall as the window and only the content between the top bar and the button scrolls, fading into the page under each of them. Once a pupil exists, "Novo Pupilo" opens the same flow as a full page at `/pupils/new`, from step 2: the back button on step 2 returns to the shelf.

| Step | What it shows |
| --- | --- |
| 1 | A large pupil in the default colour with a blank notebook, the title "Este É um Pupilo", one line ("Ele é um livro em branco e não sabe nada. Você ensina um assunto a ele e, nesse processo, testa e reforça o que sabe."), "Começar" in ink, "Como Funciona" as a quiet button under it, and the links to "Importar Pupilo" (which opens "Seu Conhecimento", where a pupil file is read), "Preferências" and "Privacidade", tertiary buttons like the shelf's footer. That the pupil is an artificial intelligence is said on "Privacidade" and "Preferências". |
| 2 | The pupil's bubble, the name field and the colour swatches. |
| 3 | The three prepared topics as full-width options, and the free field with its hint. Once a topic is set, the optional question "Quanto você já sabe sobre {topic}?" with three options, none chosen; pressing the chosen one again clears it. |
| 4 | "Me conta a primeira coisa sobre {topic}.", a field in the shape of the room's composer (a pill that grows with the text, typed or spoken, with the microphone inside), and "Ensinar". No placeholder or example says anything about the topic. |
| 5 | The pupil with its facts tab, "Anotei. Agora eu sei N coisas.", and the notebook page with the facts as noted. |
| 6 | The three examiner dots and what the exam will do, then "Continuar a Aula", which creates the pupil and opens its room. |

From step 2 the screen takes the pupil's colour: a four-segment progress bar and a back button sit above steps 2 to 5. Step 4 sends one request to the `notes` route. While it waits, the pupil thinks, the bubble says "Anotando…" and the notebook page shows an empty numbered line that grows and shrinks, and stays still under reduced motion. The reaction on step 5 is the same whatever the fact says. When nothing was noted, the pupil says it did not understand and the step stays; when the route fails, the error offers "Enviar Depois", which skips the examiners step and opens the room with a blank notebook and keeps the text on the pupil record (`unsent`). The room puts that text back in the composer, under the line "Este texto ainda não foi anotado.", and drops it from the record once a message is sent. The facts are stored as taught, with how they were taught, and the exchange opens the room's conversation. The answer to "Quanto você já sabe?" is kept on the pupil record and has one effect: with "Estou começando", and only when the source search is on, the room shows a card above the composer, "Quer ler uma fonte sobre {topic} antes de continuar?", with "Agora Não" and "Procurar", hidden while an exam runs. It goes away after either button or the first message, and it is never sent to a route or a prompt. The room's greeting says "Tudo o que eu sei veio de você. Me ensina mais?" when the notebook has facts the user taught, and "Ainda não sei nada. Me ensina?" only when it is empty.

Checked headless at 375px and 1100px with the route faked, and with the real route on two topics: no horizontal overflow, no console error, focus on each step's field or button.

## Pages outside the classroom

Four pages share one frame, `PageShell` (`components/onboarding/`): a round button back to the shelf, a title, and one 680px column (`--page-width`), the same as the first run and the classroom, so the back button sits in the same place on every screen. None of them calls a model.

| Route | What it is | Built from |
| --- | --- | --- |
| `/me` | "Seu Conhecimento": what the records in the browser say about what the user taught and what is still open. Each pupil's menu exports it to a file, and "Importar Pupilo" reads one. "Suas Conquistas" shows the user's three latest badges in a row, newest first, and "Ver Todas" opens a dialog with all fifteen in a grid; on a phone the dialog is a sheet that rises from the bottom edge, as the notebook's is, without its pull to close. An earned badge shows its medal and what the user did to earn it; one still ahead shows the outline of a medal and how to earn it. Neither says what the badge releases: that is shown when it is earned and in "Editar". Each pupil shows its points, and "Editar" in its menu opens a dialog for its name, its cover colour and the items it wears, with a still of the result. In the room, a dialog names a badge the moment it is earned (`components/badge/`). | `Insights` and the pure function `summarise` (`components/insights/`), with `lib/transfer.ts` for the file and `lib/achievements.ts` for the points |
| `/about` | "Como Funciona": the product in three steps shown one at a time, with a back and a forward button and three dots. The stage takes the height the page leaves, and the pupil grows with it up to 360px. A live pupil stays on the left of the stage and reacts, and the scene beside it changes: a sample message under the label "Você" and the note under "Pupilo", in the same bubbles as the conversation, the three examiners by name with what each asks, and a doubt card. With the examiners the pupil makes its thinking face and looks at each card in turn, then back at the user, and does it again every 7.5 s. The pieces of a scene enter once, one after another, and no step advances by itself. The sample topic is one with no prepared exam. | `HowItWorks` (`components/onboarding/`) |
| `/privacy` | "Privacidade": four sections of plain text. | `PageShell` and its `prose` class |
| `/preferences` | "Preferências": one card per category. "Aparência" holds the theme as a segmented control (Sistema, Claro, Escuro, each with an icon before its label) and text size as a slider with five marked positions, "Movimento" the animations as a segmented control, and "Som" the pupil's voice as a switch. Each setting sits under a title and one line that says what it changes. Every change applies at once. Kept in this browser. | `Preferences` (`components/preferences/`), the hook in `lib/storage.ts` |

`/me` has five parts, in this order:

| Part | What it shows | Notes |
| --- | --- | --- |
| Review card | The topic of the pupil with the most open doubts, and one button that opens its classroom. | In that pupil's tint. Left out when nobody has a doubt. |
| Totals | Four numbers: topics, facts taught, exams taken, open doubts. | The label comes before the number. Tabular figures. Four columns, two on a phone. |
| One card per pupil | A `--surface` card with the same padding on all four sides: name and topic, then "Ensinar", which opens the classroom, and a round book button that opens the pupil's notebook in its modal, where the knowledge map is; a doubt pressed there opens the classroom, which shows that pupil's doubt cards. Below them, the score of each exam in order, and the examiners' questions in four groups: "Já Sabe", "Aprendeu Depois", "Respondeu e Não Foi Aceito", "Ainda em Aberto". | Questions only. Each group has a marker and a count; an empty group is left out. |
| Rename, export and delete | A "⋯" menu after the notebook button in each card, its dots drawn at 24px. Each item has an icon: `edit`, `download`, `delete`. | Rename edits the name in place. Delete removes the pupil at once and shows a notice with "Desfazer" for about 8 seconds; the removed record is kept in memory only until then. |
| "Como Você Ensina" | Facts taught, facts corrected, and in how many of the pupil's "why" and "how" questions the user's reply added a fact. | |

Rules:

- `/me` never shows an answer or an exam criterion. It shows questions and counts.
- Everything on `/me` is computed by `summarise` from what is already stored: the conversation, the notebook and the open doubts. It needs one field the record does not have yet, `corrected`, and counts it as zero until it exists.
- A question is "Já Sabe" when the pupil got it right and never missed it, and "Aprendeu Depois" when it missed it once and got it right later. When its last answer was wrong, it is "Respondeu e Não Foi Aceito" if the pupil answered from facts in its notebook, and "Ainda em Aberto" if it had nothing to answer with.
- The page has an empty state for a browser with no pupils: a mark, a title, one line and the action.
- The running text of `/privacy` is at most 66 characters wide.
- The text of `/privacy` comes from the branding draft, with each statement checked against the code: what the browser stores, what each route receives, what the logs keep, and what goes to the model provider and to the search service.

Checked on the development server with a headless browser, at 1280px and 390px, with invented pupils: no horizontal overflow and no console error on the three routes, the menu, the delete and its undo, and the rename. "Editar", which replaced the rename, and "Suas Conquistas" were checked later the same way at 1100px and 390px, with one edit saved and one pupil deleted. At 390px the "Importar Pupilo" button in the page header reaches 34px past the screen; it was found in that check and not fixed.

## The knowledge map and the origin mark

Presentational pieces, driven by props. Neither calls a route or reads the browser's storage.

| Component | File | Props | What it shows |
| --- | --- | --- | --- |
| `FactMap` | `components/map/FactMap.tsx` | `map: KnowledgeMap` (from `lib/map.ts`), `fresh?: number[]` | The notebook as numbered nodes with lines between them, the selected entry's text under the map, and a legend. |
| `OriginMark` | `components/voice/OriginMark.tsx` | `how: Origin`, `label?: boolean` | A 16px mark for spoken, typed or pasted. Without `label` the word is the icon's accessible name. |

The map:

- A node shows the entry's number, not its text: a sentence does not fit in a node at 375px. Selecting a node writes the text under the map, with how it was taught and, for each shared term, the facts that share it. Every node is a button whose accessible name carries the full text.
- A node's place comes from its own number, on a sunflower spiral (`components/map/layout.ts`). Teaching or removing a fact moves no other node. The spiral is sized for 8, 14, 20, 30 or 40 entries, so the map only rescales when the highest number crosses one of those.
- Node size follows the field's width, with a cap of 44, 40, 36, 32 and 28px at the five sizes. The field itself is 320px wide for up to 8 entries, 400px for up to 14 and 480px above that, so a small map leaves no empty band around it. Below the cap it is a share of the width, so nodes never touch in a narrow panel. Above eight entries these nodes are under the 44px target on purpose: the notebook list is the full-size way to read the same entries.
- Treatments: a taught fact is a filled circle in `--section-facts`; a spoken fact has a second ring; a pasted fact has square corners; a guess is filled in `--section-guesses` and joined to its source facts by a thicker line of the same colour; an open exam question is a dashed circle with a question-mark icon on the rim.
- An open question has no line to any fact. A line from a question to the facts that answer it would be a hint about the exam.
- When the map has more than two lines per entry, the lines between facts rest at 20% opacity, and selecting a node draws its own lines in ink.
- A node in `fresh` enters with opacity and a 0.9 scale over `--duration-base`, and its lines fade in after it. Under reduced motion nothing animates.

Checked with a headless browser on a static build of the components (bundled with esbuild, not by Next): a map of 3 facts and one of 28 facts, 2 guesses and 2 open questions, at 375px and 1280px, with no horizontal overflow; and a full map of 46 entries in fields of 280px and 343px, with 6.6px and 8.2px between the two closest nodes. Wired into the notebook modal and `/me`, it was checked again on the development server at 375px and 1100px with a 4-fact and a 28-fact notebook. Not checked: a screen reader and a touch device.

## Motion

These rules cover the interface. How the pupil blinks, breathes, hops and changes expression is defined in the character document.

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | 150ms | Hover and press. |
| `--duration-base` | 240ms | A change of colour or opacity; something entering. |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Pointer feedback. It starts fast, so the interface answers at once. |
| `--ease` | `ease-in-out` | Colour and opacity. |
| `--ease-bounce` | `cubic-bezier(0.34, 1.32, 0.64, 1)` | Something entering, opening or changing scale: it passes its place slightly and settles (R15). |

Rules:

- Hover and press are a tint of the element's own text colour, 10% on hover and 16% while pressed, drawn as an inner layer by the `.tint` class and by every button class. Only the strength of the tint animates (`--tint`, a registered property), so the fade is visible and never lags (R36, R63). Nothing lifts on hover.
- A pressed control shrinks to 0.96. A control wider than about 200px sets `--press` near 1, so it never shrinks more than 8px in all (R54).
- A change of state (selected, current, disabled) changes colour over `--duration-base` (R70).
- On navigation the page that leaves fades out over `--duration-fast`, and only then the next one fades in over `--duration-base` and rises 8px with `--ease-bounce`, so the two never overlap. It uses React's `<ViewTransition>` in `app/template.tsx` and `::view-transition` rules in `globals.css`. With `prefers-reduced-motion` only the fades stay; "Reduzir" turns them off. The browser's own back button and a browser without the View Transitions API change the page at once.
- A dialog enters with a fade, an 8px move and a scale from 0.96, and leaves the same way before it closes. Nothing enters from scale 0.
- Something that mounts after the screen is drawn takes the `.appear` class and opens its own height, so it does not push the rest at once (R32). This relies on `interpolate-size` and `@starting-style`; a browser without them shows the element at once.
- Only `transform` properties, `opacity`, colours and the height of an `.appear` element are animated.
- A loop runs only for something happening now: the step the pupil is on, a skeleton, a spinner, the microphone while it listens (R98).
- Hover styles apply only where a mouse exists (`hover: hover` and `pointer: fine`), so a tap does not leave a control looking hovered.
- With `prefers-reduced-motion`, movement and scaling are removed. Colour changes stay. "Reduzir" on the preferences page sets `data-motion="reduce"` on the root, which stops every CSS animation and transition, and the 3D pupil, the room's greeting and the notebook's scroll check it beside the system setting (`reducedMotion` in `lib/preferences.ts`).
- Between the first screen and "Como Funciona" the pupil is one shared element: both screens wrap it in React's `<ViewTransition name="pupil">`, and the browser moves and resizes a picture of it from one place to the other over 360ms, in both directions. The picture is still while it travels and the live pupil takes over when it lands. `Pupil` creates its scene in a layout effect so the new screen's pupil is drawn when the transition starts. The browser's own back button and a browser without view transitions change screens with no animation. With `prefers-reduced-motion` or "Reduzir" the pupil does not travel.

## Accessibility

- Text meets 4.5:1 in every pairing listed under Contrast. The exceptions are stated there.
- Text sizes are in `rem` and follow the browser's text size.
- Buttons are 44px tall and fields 48px, on phones and on desktop. A smaller control extends its touch area to 44px where the pointer is coarse, with an invisible pseudo-element that takes no layout space, and touch areas of neighbours do not overlap (R18). The one exception is a node of a map with more than eight entries, recorded in AGENTS.md.
- Focus is always visible. Every control draws a 2px ink ring 2px away from it; a text field draws the same ring inside its edge.
- Nothing is conveyed by colour alone. A selected swatch has a ring and `aria-pressed`, a verdict has its word, a section has its name.
- A truncated text and an icon-only button show their full name in a tooltip (`data-tip`) on hover and on keyboard focus. The tooltip does not open on a long press.
- The character's canvas has no accessible name. The pupil's state is described in text next to it, as the character document requires. Where the browser cannot open a WebGL context, the pupil is a flat drawing of the notebook in its cover colour.
- An error is announced with `role="alert"`. The conversation is a polite live region.
- The pupil's voice starts off and stays off until the user turns it on (R122).

## What was checked

After the interface was brought in line with the design rules, a headless browser measured the application on the development server at 1280×800 and 390×844, with invented pupils in the browser storage and every route blocked, so no model was called:

| What | Measured |
| --- | --- |
| Horizontal overflow on the shelf, the classroom, the notebook, `/me`, `/about` and `/privacy` | 0px on all, at both widths |
| Text styles on screen | Every one is a pair from the type table: 14/20, 16/24, 18/24, 22/28, 26/32, 40/40 or 64/64. The number beside a row of a question card is 14px on a 24px line, to sit on the line of its 16/24 text. |
| Label to field | 4px. Field height 48px. |
| Notebook entries | 12px apart, 20px on the phone |
| Pressable things under 44px on the phone | Each has a touch area of 44px: swatches (32 + 6 on each side), chips (28 + 8), notebook tabs (36 + 4), a pressable entry and a source link (24 + 10) |
| Accent fills in the classroom with a doubt card open | Two: "Testar" and the send button |
| Height left for the conversation with a doubt card open | 168px of 800 on the desktop, 232px of 844 on the phone |
| Backdrop of a dialog | black at 40%, no blur. The notebook closes on a click outside. |
| Delete and undo on `/me` | The record leaves the browser storage and comes back at its place |
| Longest paragraph of `/privacy` | 69 characters per line on the desktop |
| A browser with no WebGL | The shelf draws, with the flat notebook, and no error reaches the page |

The type check, the linter, the unit tests and the production build pass.

Not checked: the exam while it runs, the source search with results, pressed states, `prefers-reduced-motion`, printing, voice and dictation, a screen reader, a real touch device, Safari and Firefox. `.appear`, the growing `textarea` (`field-sizing`) and the menu's and tooltip's frosted glass rely on recent CSS and were seen in Chromium only. There is no automated regression check of the screens; the token contrast test is the only automated check of the design.

## Differences from the flow prototype

The prototype defines the structure of the screens. It was written before these tokens and rules, so it differs from the application in these ways:

| In `flow.html` | In the system |
| --- | --- |
| `--board`, `--board-edge` | `--shelf`, `--shelf-edge`. |
| A shadow under the composer | No shadow outside a floating layer. |
| One `--duration` | Two durations and three curves, by what moves. |
| Composer radius 28px | Computed, 30px. |
| Bubble radius 20px, tail 6px | `--radius-lg`, tail `--radius-xs`. |
| Press `scale: .97` | `scale: 0.96`, or `--press` on a wide control. |
| `.exam` darkens the screen | The room takes `--page-dim` while an exam runs. There is no dark scope. |
| Room tint and note chip mixed inline | `--pupil-tint`, one value. |
| `--pupil` and `--on-pupil` set inline from a table in the script | `data-pupil="blue"`; the values are in the token file. |
| Section colours taken from `PupilNotebook.SECTIONS` | `--section-*` tokens. |
| Swatch with a white border and a ring at rest | No ring at rest; touch area extended to 44px. |
| `×` and `+` typed as text | Icons from the one set. |
| Hover styles on every device, and a notebook that rises | Only where a mouse exists, as a tint or a change of brightness. |
| The notebook is a drawer with marks | A centered dialog with named tabs. |
| The composer is a one-line input | It grows upward with the text. |
| No error state | Notice, with its action. |

## Open

- The cover colours wait for the brand definition.
- On the shelf, the notebooks stand slightly above the board. That comes from the camera and the slot height in the prototype, not from a token.
- A tooltip does not open on a long press, and the menu has no arrow-key navigation: its items are reached with Tab.

## Left out on purpose

- A trash that keeps a deleted pupil for days. Nothing is stored outside the page; the undo lasts while its notice is on screen.
- A second layer of primitive tokens under the semantic ones. With five screens, it would add names without adding choices.
- Utility classes, CSS-in-JS and a component library.
