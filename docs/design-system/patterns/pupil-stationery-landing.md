# The pupil, the stationery and the landing page

Front 2G. Folders: `components/pupil/`, `components/stationery/`, `components/voice/`, `components/icons.tsx`, `components/site/`. The character's own contract is [pupil-character.md](../../pupil-character.md).

## Stationery

The app's icons and illustrations are objects of school stationery drawn in isometric view: a card box, a pencil, a ruler, an eraser, a rubber stamp, a report card, a slate (`slate`), a desk microphone (`mic`), a staircase of three blocks (`steps`) and an open guidebook (`guide`), plus the pupil itself as a standing notebook. They are drawn in `scripts/stationery/figures.mjs` with the Anatomy kit and written by `npm run stationery` as SVG markup to `components/stationery/figures.ts`; `Stationery` and `PupilBook` (`components/stationery/Stationery.tsx`) draw them inline, so they read the tokens. Rules:

- There are no ink outlines (Rafa's and Vini's choice, "soft"). An object's shape comes from its lit top, which is its colour mixed 16% toward paper, from the kit's four flat side tones and from a soft contact shadow under it. Thin lines stay only inside an object, where they carry meaning: ruled rows, chalk, the guidebook's leaves, the elastic. Dashed outlines stay for empty places.
- Every colour comes from a token. A face turned from the light is its colour mixed toward ink, never toward white; there are no gradients. In the dark theme, ink is light, so the faces, the shadow and a pupil's eyes mix toward the page instead and stay darker than the top; paper parts turn light. `stillOf` resolves these colours in the current theme before writing them into an image.
- The pupil's front cover has a cloth spine band down its left edge (`pupilParts` in `scripts/stationery/figures.mjs`), so the notebook reads as a book on the shelf, in the menu and in the lesson.
- The pupil is drawn in the stationery's soft style by default; "Estilo do pupilo" in "Ajustes › Aparência" switches every pupil on screen to Vini's 3D notebook instead. The shelf boards and the menu's figures stay stationery in both.
- `PupilBook` and `PupilFront` take the colour of the nearest `data-pupil` scope. `PupilGhost` shows a blank isometric notebook with a plus sign. Tabs on the shelf and front avatar have eight lengths derived from the same section counts as the live notebook.
- An object is the same for every topic and carries no meaning about it. Nothing about an object says whether something taught is right.
- No object is drawn under 40px: below that the small parts blur. `PupilFront` has no small parts and is the one exception: 24px in the menu.
- The pupil's faces and the items it wears are drawn in `components/pupil/drawing.ts`, on the cover's plane, in the cover's units; the held calculator is a stationery object from `pupilLive`. Heart and star eyes, the tear, the note, the Z's and the worn items are the only marks on a cover not derived from its colour, since none is pressed into it.
- `star`, a star sticker in the pupil's colour with a die-cut paper edge, appears only on an exam result; it is the same at any score, so it never rewards one. The stamp is drawn but no screen uses it.

| Place | Objects |
| --- | --- |
| Menu | A bookcase for the shelf, a report for progress, a slate for the class, a gear for settings and an open book for help. The new pupil uses `PupilGhost`. |
| "Pupilos" in the menu | A perspective still of each pupil with its current tabs and accessories. |
| The lesson's ways to teach | "Diga o que é" the card box, "Dê um exemplo" the eraser, "Conte por que acontece" the pencil, "Compare com outra coisa" the ruler, "Conte o passo a passo" a staircase of three blocks (`steps`) and "Ensine falando" a desk microphone (`mic`): six cards, six objects. |
| Exam result | The star beside the score, and the card box before each question in the lists that offer a source. |
| "Em números" | Facts and doubts solved the card box, topics and corrected facts the pencil, exams the ruler, open doubts the eraser. "Perguntas respondidas" keeps its bar and number, with the ruler beside the number. |

## The blank notebook

- **Blank notebook.** Before it wakes it stands still: no breathing and no lean toward the pointer, so its first movement is the waking.

The eyes have independent lids and brows. A wink closes only the touched eye. Frames and patches follow the gaze, and the mouth follows it more slowly.

The orthographic camera shares its projection with the stationery generator. The spine holds a hinged cover and the tabs extend with section counts.

The default live notebook uses one shared WebGL renderer with an SVG face and a drawn fallback. The sticker art is [Twemoji 15.1.0](https://github.com/jdecked/twemoji), by Twitter, Inc and other contributors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Run `npm run stickers` to refresh the shapes. The white outline and shadow are applied at render time.

Drag the lesson notebook horizontally to turn it or vertically to tilt it. A quick throw coasts and can make the pupil dizzy. Double-click to reset. Reduced motion keeps direct manipulation and skips the throw.

The leather option adds a stitched seam around the cover. In the accessories preview the cover swings about its spine in 600 ms and opens instantly with reduced motion.
## The landing page

- **Links.** The three "Começar a ensinar" links to the app at `/app`, which needs no account, and the "Criar conta da escola ou entrar" link to escola.usepupilo.com are `ButtonLink` in the primary variant and do not prefetch. "See how it works" and "Ver demo do professor", which opens escola.usepupilo.com at the demo teacher's panel (`#demo`), stay a plain `<a class="quiet">`, the lighter action. The footer links to the app and to Pupilo Escola. Its "Para agentes e desenvolvedores" is a plain `<a>` to `/llms.txt`, a static file rather than a page, and the page's head names that file as its `text/markdown` alternate.
- **The pupil's drawing has no accessible name** (WCAG 1.1.1, as [pupil-character.md](../../pupil-character.md) requires). `DrawnPupil`, the `Pupil3D` canvas, the stationery SVGs and `PupilAvatar`'s still (`alt=""`) are hidden from assistive technology. On the landing, the blank notebook in "It starts blank" is said by the moment's own title and text beside it, not by a label on the drawing.
- **Example pieces.** Each piece of the interface drawn as an example is a `<figure>` whose name says it is an example, holding only text, lists and marks: no element is focusable and none has a control's role, so nothing is read as a real control (WCAG 4.1.2). Its text stays readable. The knowledge map is one `role="img"` with a description.
- **Testimonials.** Each card pairs a short quote with the speaker's portrait and name. A student's caption includes the topic and the pupil, drawn beside the portrait in the student's chosen colour. An educator's caption includes their role. The portrait uses empty alternative text because the speaker's name is already in the caption. Cards sit three across on wide screens, two across at intermediate widths, and stack on narrow screens.
- **Sources in the hero.** Under the explanation, one `muted small` line links the two reviews its first sentence rests on (Roscoe & Chi 2007, Lachner et al. 2022, both in `docs/sources.md`) and states the red-team count with a link to the experiment. It holds measured facts only, no testimonial.
- **Motion.** The heading, explanation and controls in the hero paint without an entrance animation. The lesson stage's entrance, the reveals and the hero lesson's lines play only under `prefers-reduced-motion: no-preference`; `Lesson` and `Reveal` also stop when `reducedMotion()` is true at mount, so "Reduzir" leaves the page complete and still. The microphone's ring plays three times, under five seconds. The hero lesson replays every 10.2 s while it is in view and has no pause control (WCAG 2.2.2): an open question for the owner.
- **Language.** The first render uses Brazilian Portuguese. The page follows the existing language preference when JavaScript runs.

The shelf uses the same face renderer as the live pupil. A question mark moves inside the thought cloud while the surrounding puffs animate independently.

The shelf search, filter and close controls, the sidebar toggle and both theme symbols use Google Material Symbols Rounded at weight 400. The Apache 2.0 license is in [material-symbols-LICENSE.txt](../../material-symbols-LICENSE.txt).

Changing theme or contrast repaints the cover, hat and elastic in place. The pupil keeps its orientation.
