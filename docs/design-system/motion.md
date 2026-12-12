# Motion

These rules cover the interface. How the pupil blinks, breathes, hops and changes expression is defined in the character document, [pupil-character.md](../pupil-character.md). The values are in [`app/tokens.css`](../../app/tokens.css).

| Token | Use |
| --- | --- |
| `--duration-fast` | Hover and press. |
| `--duration-base` | Something entering; a notebook rising on hover. |
| `--ease-out`, `--ease`, `--ease-bounce` | Every transition. The curve starts fast, so the interface answers at once. |

Rules:

- A page change inside the menu (Vini's #3): `app/(app)/template.tsx` wraps each page in React's `ViewTransition`, so the page that leaves fades out over `--duration-fast` and the next one fades in over `--duration-base`, never both at once. The menu stays still. The system’s reduced-motion setting or “Reduzir” in the app turns off both fades. The browser's back button changes the page at once, as Next runs no view transition for it.
- The menu folding into its rail: the column's width moves over `--duration-base` while the labels and titles fade and the icons stay put; the footer, which turns from a row into a column, fades out and back once the width has settled. A tip names each icon on the rail, entering with a fade and a 4px move after 400ms on hover or keyboard focus.
- The theme toggle in the menu's corner: the new theme is revealed by a circle growing from the button over 480ms (a `clip-path` on the view transition's new snapshot, the one animation that is not a transform, opacity or colour), with the old theme held still under it. Browsers without view transitions, the system's reduced-motion setting and “Reduzir” change the theme at once.

- Only `transform` properties, `opacity` and background colour are animated.
- An overlay enters with a fade and a short move. Nothing enters from scale 0, and nothing uses ease-in.
- Hover styles apply only where a mouse exists (`hover: hover` and `pointer: fine`), so a tap does not leave a control looking hovered.
- With `prefers-reduced-motion`, movement and scaling are removed. Colour changes stay. "Reduzir" on the preferences page sets `data-motion="reduce"` on the root, which stops every CSS animation and transition (see [history.md](history.md#differences-from-the-flow-prototype)).

The motion of single components is described beside them: the exam's in [patterns/exam-and-tour.md](patterns/exam-and-tour.md), the demo's in the same file, the map's in [patterns/notebook-and-dialogs.md](patterns/notebook-and-dialogs.md).
