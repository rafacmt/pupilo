# Decisions

What is still open, and what was left out on purpose, with the reasons.

## Open

- Colour values and the type family wait for the brand definition.
- On the shelf, the notebooks stand slightly above the board. That comes from the camera and the slot height in the prototype, not from a token.
- The application's composer is still a one-line field; growing upward with the text is not built yet.
- Where component styles live in the application is for its structure to decide.

## Left out on purpose

- A second layer of primitive tokens under the semantic ones. With five screens, it would add names without adding choices.
- Components no screen uses: toggles, segmented controls, tooltips. The menu has no icon-only rail, which would need tooltips and would tell pupils apart by colour alone.
- Utility classes, CSS-in-JS and an external component library. The primitives in `components/ui/` are not one: they are the app's own markup, extracted once it repeats three times ([primitives.md](primitives.md)).
