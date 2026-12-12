# Primitives

A primitive is a component in `components/ui/` that stands for a raw element or a global class the screens repeat: a button, a field, a notice, a dialog, a colour swatch. It exists because the same markup is written three times or more, which is the repository's rule for extracting ([AGENTS.md](../../AGENTS.md#code)). It is not an external component library.

This file is the convention every primitive follows. The folder holds `Button` and `ButtonLink`, `Field` and `Notice`, `Dialog` and `Swatch`; `IconButton` comes with its first use. Text only a screen reader hears uses the global `.visually-hidden` class, never a copy in a module.

## Files

- One primitive per file, `components/ui/<Name>.tsx`, exported by name. No default export and no `index.ts` that re-exports the folder.
- Its styles sit beside it in `components/ui/<Name>.module.css`. A hook that goes with a primitive sits beside it too: `useDialog`, in `components/ui/useDialog.ts`, opens a `Dialog` when it mounts and plays its exit.
- Its stories, `components/ui/<Name>.stories.tsx`, and any browser spec are tests: nothing imports them, and that is allowed.
- A new primitive arrives in the same change as its first uses. A primitive that nothing calls is not merged.
- Each primitive gets one line in the index of [components.md](components.md), with its name, its file and what it is for, and its row in the "Controls" table there. `docs.test.ts` fails when a file of `components/ui/` is missing from the index.

## The first comment

The file's first comment is the contract on the exported component, and its first three lines say, in this order, what it is, when to use it, and what it guarantees for accessibility, with the WCAG 2.2 criterion or the APG pattern:

```tsx
/**
 * A round button with one icon and no visible text.
 * Use it for close, mute and the send button; use Button when the action has a visible label.
 * Accessibility: `label` is required and becomes the accessible name (4.1.2); 44px target; focus ring by outline (2.4.7).
 */
export function IconButton({ label, icon, ...rest }: IconButtonProps) {
```

Anything else the caller must know goes after those three lines. No other comment is needed unless a reader would otherwise use the code wrong.

## Text comes from the caller

A primitive holds no text the user sees or hears. Every label, accessible name, hint, error and announcement arrives as a prop, already translated: the screen picks it with `useText` (`lib/i18n.ts`), and the primitive never imports that module. This keeps primitives free of the browser-bound modules the mobile app cannot load.

When a control cannot work without a name, the name is a required prop of type `string` (`IconButton`'s `label`, `Swatch`'s `label`, `Dialog`'s `labelledBy`, the id of its visible title), so the type checker refuses a control with no name (WCAG 4.1.2).

## State lives in attributes

- A state that ARIA or HTML can say is written that way, and the CSS selects on it: `disabled`, `aria-pressed`, `aria-expanded`, `aria-current`, `aria-invalid`, `aria-busy`, a radio's `checked`. The code already does this, for example `.toggle[aria-pressed="true"]` on the "Sem consulta" toggle in `components/room/Room.module.css`.
- Any other state or variant is a `data-*` attribute: `data-variant="quiet"`, `data-shape="round"`, `data-closing`. Never a class name per state such as `.selected` or `.is-open`.
- A variant is one string-union prop (`variant: 'primary' | 'quiet' | 'ghost'`), not a set of booleans.

## Props

- Native props pass through to the element with `...rest`, and `ref` reaches the element (React 19 passes it as a prop).
- A button's `type` is `"button"` unless the caller says `"submit"`.
- No prop that no caller uses. A second size or tone arrives with the screen that needs it.

## Style

- Every colour, size, weight, radius, space, shadow and duration is a token from [`app/tokens.css`](../../app/tokens.css) ([tokens.md](tokens.md)). The focus ring is an `outline`, never only a `box-shadow`, so it survives forced colours.
- While the planned migration runs, a primitive renders the global classes that exist today (`.primary`, `.quiet`, `.ghost`, `.icon` and the others in `app/globals.css`), so no screen changes by a pixel. Moving that CSS into the primitive's module is a later, separate change.
- The target is at least 44px (`--control`), WCAG 2.5.8 being 24px. A smaller drawing extends its hit area to 44px, as the swatch does.

## Tests

Each primitive has a story for every state in its row of the "Controls" table, an axe check with no violation, and a keyboard check of what it promises. Stories use the example pupils of `lib/examples.ts`, never real personal data, and never show a correct answer or an exam criterion.
