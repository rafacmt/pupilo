# The pupil character

Pupilo's character is a small 3D notebook that stands upright, with a face on its cover. This document is its contract: what each visible part means, which events it reacts to, and how the app drives it.

The first implementation is a prototype in [`prototypes/pupil-notebook`](../prototypes/pupil-notebook). The app uses a TypeScript port in [`components/pupil`](../components/pupil): `scene.ts` draws it with three.js from npm, `reactions.ts` holds the tables below, `Pupil.tsx` is the React component, and `stills.ts` draws the shelf. The port keeps `setColor`, `setSections`, `react` and `dispose`, adds `capture` for still images and `paint` for the shelf, and leaves out `setExpression`, `setActivity` and the `reading` and `searching` activities, which no screen uses yet. Neither version calls a model or a server.

## Why a notebook

Pupilo's thesis is that the agent's knowledge lives outside the model, in a file anyone can open and read. A notebook on a shelf is that file, drawn as an object. The character and the architecture say the same thing.

The notebook is the pupil's memory, and the face makes it someone you teach. Each pupil has one notebook, one cover colour and one topic.

## What the object shows

Every visible part carries one piece of state. Nothing is decoration.

| Part | Shows | Driven by |
| --- | --- | --- |
| Cover colour | Which pupil this is | `setColor` |
| Thickness of the page block | How much the pupil holds: facts plus guesses | `setSections` |
| Four side tabs | Which sections of the notebook have content, and how much | `setSections` |
| Face | What the pupil is feeling right now | `react`, `setExpression` |
| Magnifier and flying pages | The pupil is looking something up | `react`, `setActivity` |
| Thought bubble | What the pupil is doing in its head, as an icon: three dots (thinking), two linked dots (joining facts), the signs of arithmetic, one after another (a sum), a question mark (asking), a tilted question mark (not knowing), a scribble (frustrated), a gear or a lock | `react` |
| Calculator | The pupil is doing a sum: a small calculator pops up in front of the notebook, low and to one side, as if held up, with `--ease-bounce`, and goes when the face changes. Only the live pupil shows it. With reduced motion it appears and goes at once | `react` |
| Sleeping Z's | Three Z's that drift out of the mouth one after another while the pupil sleeps, growing and fading as they rise | `react` |
| Speech bubble | The whistle: a round bubble beside the mouth, with a short tail that points at the pupil and a Material Symbols `music_note` icon floating in its middle | `react` |
| The shape of the tabs' ends, glasses, sunglasses, stickers on the back cover, leather cover | Items the user put on this pupil. Each is released by one badge of the user, listed in [Accessories](#accessories). | `setAccessories` |
| Grain, groove on the cover, page lines | Nothing. They make it read as a real notebook. | fixed |

The grain and the pressed groove are one bump map on the cover material, so they take the cover colour by themselves. Any future pressed or embossed detail should be added to that map, not drawn in a fixed colour.

## Accessories

A pupil earns points from its own record. When a pupil reaches an achievement's mark, the user earns a badge, and the badge releases one item that every pupil of that user may wear. The badges are the user's and the items are the pupils': `lib/achievements.ts` derives both, the browser keeps the user's badges under their own key, and each record keeps the items put on that pupil.

| Badge | Level | The user earns it when one pupil has | Item it releases | How it is drawn |
| --- | --- | --- | --- | --- |
| Primeiras Linhas | Bronze | 5 facts taught | Ribbon | A band the whole height of the front cover near its right edge, where a notebook's band sits, in a darker shade of the cover |
| Caderno Recheado | Silver | 20 facts taught | Glasses | Round ink frames |
| Enciclopédia Viva | Gold | 40 facts taught | Space stickers | A set of eight emoji for the back cover |
| Frio na Barriga | Bronze | one exam finished | Tab shapes | The outer end of the four side tabs cut in a V, in a point or round, instead of straight. The tabs stay on the right, with the same colours and lengths |
| Casca Grossa | Silver | 5 exams finished | Pirate eye patch | A dark patch over the right eye, on a strap across the face |
| Lenda da Sala | Gold | 15 exams finished | Juliet glasses | Angular lenses with an orange tint in a steel frame |
| Passou de Ano | Bronze | one exam with 5 of 6 | Stickers | Up to three emoji, each on a round paper sticker on the back cover; this badge releases the first set of eight |
| Mão Quente | Silver | 3 exams with 5 of 6 or more | Christmas hat | Red cloth that rises from a puffy white brim, leans over and droops to one side, where a white ball hangs. The brim sits straight on the top edge |
| Orgulho do Mestre | Gold | 6 exams with 5 of 6 or more | Leather cover | Soft creases and a row of stitches added to the cover's bump map, so they take the cover colour |
| Agora Vai | Bronze | one question missed in an exam and answered right later | Heart glasses | Heart-shaped lenses with a pink tint in a red frame |
| Desata-Nós | Silver | 3 such questions | Cat-eye glasses | A purple frame with the outer corners swept up |
| Sem Pontas Soltas | Gold | 6 such questions | Sunglasses | Dark tinted lenses in a thick ink frame |
| Papo Reto | | 5 facts taught by speaking | Vampire teeth | Two white fangs hanging from the line of the mouth |
| Ligou os Pontos | | 3 conclusions of its own kept | Animal stickers | A set of eight |
| Pensando Melhor | | 3 facts replaced by the user | Food stickers | A set of eight |

Four tasks have three levels, bronze, silver and gold: the same task done more with the same pupil. Each level is a badge of its own, with its own name and a medal in its metal, and releases its own item. The three badges with no level have a gold medal.

A pupil wears one pair of glasses at a time. What is worn is drawn as flat illustration, not as ink lines: a thick frame in one colour with one darker shade on its lower half, a tinted lens with two slanted bands of light, and a soft shadow on the cover under it. Every lens is half transparent, so the expressions still show through, and the eyes are drawn 15% smaller behind glasses; the eye patch is the one item that hides an eye. Glasses, patch and teeth are on the face texture and move with the face.

Points: 1 for each taught fact up to 40, where the facts tab is full; 10 for each exam finished, 10 more for 5 of 6 and 10 more again for 6 of 6; 5 for each question missed in one exam and answered right later. A pasted fact earns no point and counts for no achievement.

The rules these keep:

- Points count facts, never whether a fact is true. A wrong fact earns what a right one earns. The exam score they reward is already on screen.
- Nothing rewards time of use: there is no streak, no daily goal and no reminder.
- A badge earned during a conversation opens a dialog in the room that shows one badge at a time: the badge, the item it releases and a still of this pupil wearing that item alone. With two or more the user steps through them with "Próxima" or the dots. It opens for any new badge, whether it came from an exam or from the number of facts, and a wrong fact brings it as a right one does. A badge earned in an exam is also named in one line of the conversation, after the score, and the pupil that earned it puts the item on; for one earned in the lesson the dialog offers to put it on.
- A sticker is paper stuck on the cover, not pressed into it, so it keeps the emoji's own colours. The stickers, the hat, the steel of the Juliet frame and the tint of the lenses are the parts that do not derive from the cover colour: none of them is pressed into the cover.
- A badge still ahead shows how to earn it and never the item it releases: its medal is an outline with no mark, and no screen lists the items not released yet.
- A badge is never taken back, whether facts are removed or the pupil that earned it is deleted. Points are counted from the records as they are, so they fall when facts are removed.
- "Editar" on "Seu Conhecimento" changes a pupil's name, its cover colour and the items it wears, with a still of the result before anything is saved. An item no badge released is not offered, and a record that claims one is drawn without it. Badges come from the records, so importing a pupil that reaches a mark earns its badge, and a file edited by hand can claim one.

## The four tabs

A tab exists only when its section has content. Its length grows with the amount.

| Tab | Colour | Appears when | Full length at | Source in the app |
| --- | --- | --- | --- | --- |
| `facts` | blue | the user teaches the first fact | 40 | notebook entries the user taught |
| `guesses` | violet | the pupil keeps its first conclusion | 10 | notebook entries the pupil derived, each with the facts it came from |
| `doubts` | yellow | the pupil returns from an exam with questions | 6 | exam questions it failed and the user has not addressed yet |
| `exam` | green | the pupil has taken an exam | 6 | score of the last exam; `null` means no exam yet |

A newly created pupil is a plain notebook with no tabs.

`exam: 0` and `exam: null` are different states: a pupil that scored zero has a short green tab, a pupil that never took an exam has none.

The tab colours are the same for every pupil, so a shelf of notebooks can be read at a glance.

## API

```js
const pupil = PupilNotebook.create(container, { color, sections })
```

| Method | Use |
| --- | --- |
| `setColor(color)` | Cover colour, any CSS colour string. |
| `setSections({ facts, guesses, doubts, exam })` | Counts for the tabs and the thickness. Pass only what changed. |
| `setAccessories({ glasses, leather, stickers, tabs, ribbon, teeth, patch, hat })` | What the pupil wears, as `wornBy` in `lib/achievements.ts` returns it. |
| `react(event)` | Tell the pupil something happened. It picks the expression, the hop and how long to hold it. This is the call the app should use. |
| `setExpression(name)` | Force an expression. For tools and tests. |
| `setActivity(name)` | `idle`, `reading` or `searching`. |
| `talk(on)` | Move the mouth as if talking, while `on`. The room turns it on while the pupil's voice reads a reply aloud. |
| `dispose()` | Stop the loop and remove the canvas. |

`PupilNotebook.EXPRESSIONS`, `PupilNotebook.EVENTS` and `PupilNotebook.SECTIONS` list the valid names. An unknown expression or event throws, so a typo fails loudly during development.

The user can drag the notebook to turn it, double-click to face it front, and press an eye to make the pupil shut it: the eye closes at once, stays shut while held and opens on release. A poke annoys it and several quick pokes make it angry; these two faces come only from poking, never from what was taught. That needs no code from the app. Spinning it about two full turns in quick succession, by dragging or by letting it coast, makes it dizzy for 2.6 s; spinning on keeps it dizzy.

## Expressions

The face is two eyes and a mouth in one ink colour, printed on the cover. An expression is a set of numbers (eye size and place, top lid, lid tilt, glint position, mouth curve, width and place). Changing expression eases every number toward the new set, so one shape morphs into the next. A blink lasts 0.2 s: the lid shuts in the first third and opens over the rest. The pupil blinks every 2.4 to 5 s, and when `react` changes its expression, so the new face opens with the eyes. Every ease in the scene is stepped by the time since the last frame, so a reaction lasts the same on a 60 Hz and on a 120 Hz screen.

| Name | Reads as | Shape |
| --- | --- | --- |
| `attentive` | listening, at rest | round eyes set wide apart and close to the mouth, short smile |
| `understood` | "got it" | eyes shut as arcs bowing up, smile |
| `curious` | has a question | eyes as at rest, looking from one side to the other every 2.6 s as if searching, the mouth an O far to one side |
| `confused` | two things do not fit | one eye half closed, mouth slightly down |
| `unsure` | "I don't know that yet" | eyes open, looking aside, small flat mouth |
| `thinking` | working something out | both eyes open and moved up and to one side, small mouth off-centre to the other |
| `pondering` | weighing the exam ahead | the right brow arched up and the left one level, both eyes wide open and the right a little larger, small flat mouth off-centre |
| `proud` | did well | chin up: the whole face lifted and a little to one side, eyes shut as arcs bowing up, a small open mouth |
| `annoyed` | the user pokes an eye | lids slightly lowered and tilted inward, mouth slightly down |
| `angry` | four pokes within two seconds | lids lowered and tilted inward, frown, a hop, and the top of the cover flushed a dark red that fades out by the middle (`--pupil-red` mixed with ink, so it shows on the red cover too) |
| `smitten` | was just given a name | large red heart eyes that beat, closer together than the plain eyes, the face lifted a little, short smile |
| `starry` | passed the exam | yellow star eyes that sway and twinkle, the face lifted a little, a wide open mouth |
| `dizzy` | was spun round fast | swirl eyes that keep turning, small open mouth |
| `reasoning` | joining facts into a conclusion | both lids lowered and level, looking aside, flat mouth off-centre |
| `calculating` | doing a sum | round eyes wide open, moved up and to the side thinking does not use, small mouth, a calculator in front |
| `upset` | a little annoyed that something failed | lids half lowered and level, mouth slightly down and off-centre |
| `frustrated` | failed again | eyes squeezed, wide flat mouth |
| `sad` | got an exam answer wrong | lids drooping outward, mouth turned down |
| `verySad` | failed the exam | lids drooping further, mouth well down, a large light blue tear with a white glint under one eye (`--section-facts`) |
| `tired` | a long lesson | heavy lids, flat mouth |
| `sleepy` | nothing has happened for minutes | eyes closed as arcs bowing down, a round open mouth that grows and shrinks with each 3 s breath |
| `whistling` | distracted while nothing happens | looking up and aside, the mouth an O off-centre that widens once per note |

## Talking

While the pupil's voice reads a reply aloud (the voice is on in the room and the browser is speaking), its mouth moves: it opens and shuts in quick flaps of uneven height, over whatever face it has, and an O mouth shrinks and grows instead. The flaps do not follow the words; they start when the browser starts reading and stop when it ends or is cut short. With reduced motion the mouth holds still.

## Activities

| Name | What happens |
| --- | --- |
| `idle` | Blinks, breathes, and looks at the mouse pointer anywhere on the page: the eyes and the mouth follow it, the body leans only slightly and after them: the face is there in about a quarter of a second, the body in about 0.7 s. A screen can point its gaze at a place on the page instead (`look`), as "Como Funciona" does with the examiners' cards. |
| `reading` | Lids lower in focus and the eyes run along a line and jump back, about 2.6 lines per second. |
| `searching` | A magnifier sits over one eye, which appears larger, and small web pages fly in and into the notebook. |

`searching` is staged. No search runs yet.

## Events

The app does not choose expressions. It reports what happened, and the table inside `pupil-notebook.js` decides the reaction. Changing how the pupil feels about an event is a one-line change in that table.

| Event | Emitted when | Expression | Hop | Holds |
| --- | --- | --- | --- | --- |
| `pupil.arrived` | the user opens a new pupil's room for the first time | curious, then attentive with a hop | yes | 1.8 s |
| `turn.waiting` | a request is in flight | thinking, thought: three dots | | until the next event |
| `turn.reasoning` | the request reported the premises it joined (step `premises`) | reasoning, thought: linked dots | | until the next event |
| `turn.calculating` | the request reported that a conclusion used a sum done by code (step `calculated`) | calculating, thought: the signs of arithmetic in turn, a calculator in front | | until the next event |
| `fact.added` | the note step stored a new fact | understood | yes | 1.6 s |
| `fact.removed` | the user asked to drop or replace a fact | attentive | yes | 0.8 s |
| `fact.conflict` | a new fact contradicts an older one | confused | | 4 s |
| `message.unclear` | the message taught nothing the pupil could note | confused | | 2.6 s |
| `question.asked` | the pupil asks why or how | curious, thought: question mark | | 4 s |
| `question.answered` | the pupil answered a question or a request from the notebook | understood | | 1.6 s |
| `question.unknown` | the user asked something the notebook does not support, or a visiting examiner's question opens its doubt card | unsure, thought: tilted question mark | | 3 s |
| `guess.proposed` | the pupil offers a conclusion and asks if it is right | curious | yes | 5 s |
| `guess.confirmed` | the user said yes; the guess is stored | proud | yes | 2 s |
| `guess.rejected` | the user said no; the guess is dropped | unsure | | 1.8 s |
| `exam.started` | the exam begins | pondering | | 5 s |
| `exam.answer.right` | an answer was graded right | proud | yes | until the next event |
| `exam.answer.wrong` | an answer was graded wrong, or the pupil abstained | sad | | until the next event |
| `exam.passed` | the exam ended at or above the pass mark | starry | yes | 4 s |
| `exam.failed` | the exam ended below the pass mark | verySad | | 4 s |
| `request.failed` | a request failed and the screen shows an error (noting the first fact, a lesson turn, asking a doubt again, the exam) | upset | | until the next event, which is the user's next action: sending again, starting the exam again, or leaving |
| `request.failed.again` | shown by `Pupil.tsx` in place of `request.failed` when no request ended well since the last failure | frustrated, thought: scribble | | until the next event |
| `pupil.idle` | 45 s in the room with no pointer, key or wheel input, and no request, exam or error on screen | whistling, speech bubble with a note | | 5 s, then `rest`; again at 90 s and 135 s, three times in all; any input other than a poke on the pupil ends it sooner and starts the count again |
| `pupil.sleepy` | 3 min with no input under the same conditions | sleepy, Z's drifting out of the mouth | | until any input, which plays `rest` |
| `pupil.named` | the user names the pupil in the first run, before it asks what it will learn | smitten | | 1.8 s |
| `pupil.tired` | after every 30th lesson turn in one visit to the room, once that turn's events have played | tired | | 4 s |
| `hover.start` | the pointer is over "Começar" on the first run's welcome | understood | | until the next event |
| `hover.about` | the pointer is over "Como Funciona" on the welcome | thinking, thought: question mark | | until the next event |
| `hover.preferences` | the pointer is over "Preferências" on the welcome | thinking, thought: gear | | until the next event |
| `hover.privacy` | the pointer is over "Privacidade" on the welcome | thinking, thought: lock | | until the next event |
| `source.reading` | the pupil and the user are reading a source | activity: reading | | until `rest` |
| `source.searching` | the pupil is looking something up | activity: searching | | until `rest` |
| `rest` | nothing is happening | attentive, activity: idle | | |

After the hold time the face returns to `attentive`.

The three shaped eyes (heart, star, swirl) replace both eyes. A shape bounces in over 0.9 s, overshooting and settling like a spring, and shrinks out when the expression changes; a new shape waits until the old one has gone. The heart and the star are in colour, with no outline, and seem to jump out of the cover: a soft shadow falls under each and a lighter line inside is the light it catches. The star's outline, with its rounded tips, and both lines are the owner's drawings. The heart is `--pupil-red` and the star `--pupil-yellow`; on a cover of that same colour the heart is `--pupil-pink` and the star `--pupil-orange`, so they still show. The swirl is in ink, pressed like the plain eyes. The heart beats and the star sways and twinkles; the swirl turns and throbs in a loop for as long as it shows. With reduced motion they appear and go at once and hold still.

The thought bubble is an SVG drawn by `Pupil.tsx` over the canvas, beside the notebook's head: two small puffs and a translucent cloud, with a solid icon in one of the notebook's section colours. It stays until the next event; any event without a thought removes it. While the pupil does a sum the bubble shows +, −, ×, ÷ and = in turn, each for 0.8 s; with reduced motion it shows the plus alone. A question mark in it, straight or tilted, sways around its foot and bobs a little in a loop, like a balloon tied to the floor; with reduced motion it holds still. The puffs and the cloud appear one after another, from the head outward, and leave in the reverse order. They are CSS transitions, so a new thought reverses them midway, and the old icon fades into the new one, as when the pointer moves from "Como Funciona" to "Preferências". Leaving one of the welcome's links plays `rest`, and so does pressing "Começar", so a tap on a touch screen does not carry the smile into the next step. The live pupil is only on the welcome, so the same links on the shelf have no reaction.

The whistle uses a speech bubble instead, since a whistle is a sound and not a thought. While the face whistles or sleeps, the scene projects the corner of the mouth to the screen each frame and keeps it in `--mouth-x` and `--mouth-y` on the pupil's element, and projects a point of the cover 200 px of the face drawing to the right of it into `--speech-x`. The bubble's short tail points down at that point, without reaching the mouth, and its body sits beside the cover. Since that point is on the cover, the gap between mouth and bubble narrows as the pupil turns toward profile, and the bubble stays beside the cover. One `music_note` icon floats in the middle of the bubble, swaying and bobbing in a 1.6 s loop, a little past the bubble's edge at the top, and the mouth, an O, widens every 0.8 s. Asleep, three Z's leave the mouth one per second, drifting right past the cover, then rising, growing and fading over 3 s. With reduced motion the note and the Z's stand still and the mouth does not widen.

Sad, frustrated and upset follow the exam's grading and the app's failures only. Teaching never triggers them: a wrong fact gets the same reaction as a right one. Waiting, reasoning, calculating, idle, hover and `rest` are marked `ongoing` in the table, so they do not count as a request that ended well and keep the count of failures in a row.

`pupil.arrived` also plays the arrival: over 1.2 s the notebook rises from below the floor, turns a full circle to its resting angle and settles with a small overshoot; when the hold ends it hops once. With `prefers-reduced-motion` the notebook is simply in place.

A hop lasts 0.7 s. The notebook crouches, leaves the floor, rises and falls along a parabola to 0.18 units, about a ninth of its height, then lands and settles. It is up to 7% taller while it moves fast through the air and up to 7% shorter in the crouch and on landing, and 5% narrower or wider the other way, so it keeps its volume. A hop asked for while another plays is dropped.

The pass mark is 5 of 6, the same threshold the knowledge-leakage eval uses.

## On the shelf

The pupils on the shelf and in the cover flow are not live scenes: the one hidden scene that draws the stills paints each into its own canvas. On the shelf the canvas lies over a still image, which hides once the canvas shows; in the cover flow the canvas is the notebook, and the turn draws it too, with the face the pupil has at that moment. `useLiveStills` asks for a paint when a pupil's face changes: it blinks at its own times, every 2.4 to 5 s, and its eyes and mouth follow the mouse while its body stays as it stands. At most four pupils are painted for their faces in a frame; the others wait for the next. In a headless Chromium on an Apple M3 Max, with eight pupils and the mouse sweeping the row, the shelf held 120 frames a second on a 120 Hz frame clock and the cover flow, where the sweep also turns every notebook, 61; no slower machine was measured. On a touch screen there is no mouse, so they only blink. With reduced motion, or without WebGL, nothing moves.

Now and then one of them does something by itself (`components/shelf/acts.ts`): after 3 to 8 s one pupil starts an act, then every 10 to 20 s another. A pupil rests 30 s after its act before it can start one again, so one pupil never goes straight from whistling to sleeping. No two pupils do the same act at once, and a pupil does one at a time, so with more pupils than acts most of them only blink and look.

| Act | Face | Shows | Lasts |
| --- | --- | --- | --- |
| whistling | `whistling` | the speech bubble with a note | 5 s |
| sleepy | `sleepy` | the Z's; its eyes stop following the mouse | 12 s |
| wondering, only a pupil with an open doubt | `unsure` | the `doubt` thought bubble | 2.6 s |

These are drawn at random, not from the 45 s and 3 min without input that bring the same faces in the room, and none of them is a face of the exam's grading or of a failure. With reduced motion no pupil does any.

## How the app connects to it

The character is a view of state the app already has. Two calls per update, in this order:

1. `setSections(...)` with counts derived from the notebook.
2. `react(...)` with the event for what just happened.

### Counts

| Count | Derivation |
| --- | --- |
| `facts` | notebook entries with no list of source facts |
| `guesses` | notebook entries that carry the facts they were derived from |
| `doubts` | questions failed in the last exam, minus those the user has addressed since |
| `exam` | score of the last exam, or `null` |

A doubt stays open until the next exam, where its question either passes or stays.

### A teaching turn

| Step | App state | Calls |
| --- | --- | --- |
| The user sends a message | request in flight | `react('turn.waiting')` |
| The note step added a fact | new notebook | `setSections`, `react('fact.added')` |
| The note step removed or replaced a fact | new notebook | `setSections`, `react('fact.removed')` |
| The new fact contradicts an older one | new notebook | `setSections`, `react('fact.conflict')` |
| Nothing could be noted | unchanged | `react('message.unclear')` |
| The pupil's reply ends in a question | | `react('question.asked')` |
| The pupil's reply carries a guess | pending guess | `react('guess.proposed')` |
| The user confirms the guess | new notebook | `setSections`, `react('guess.confirmed')` |
| The user rejects the guess | unchanged | `react('guess.rejected')` |
| The user asks something the notebook answers | unchanged | `react('question.answered')` |
| The user asks something not in the notebook | unchanged | `react('question.unknown')` |

When one turn produces two events (a fact was added and the pupil asks a question), send the notebook event first and the question event once the first hold ends.

### An exam

| Step | Calls |
| --- | --- |
| The exam opens | `react('exam.started')` |
| Each answer is revealed | `react('exam.answer.right')` or `react('exam.answer.wrong')` |
| The score is shown | `setSections({ exam: score, doubts: failed })`, then `react('exam.passed')` or `react('exam.failed')` |

## Rules

- The flow is one way: the app tells the pupil what happened. The character never decides anything and holds no knowledge.
- The character shows no text. What the pupil says belongs to the chat.
- The character must never signal whether something the user taught is true. It reacts to what was stored, not to whether it is correct. A wrong fact gets the same `understood` as a right one.
- `prefers-reduced-motion` is respected: no hop, no breathing, no blink, no flying pages, and expressions switch without morphing.

## Limitations

- The face is a texture on the cover, so it disappears when the notebook is seen edge-on.
- Each live pupil opens its own WebGL context, and browsers allow only a few. The app shows at most one live pupil at a time. The shelf's and the cover flow's pupils are drawn by one shared scene, into a canvas each, painted again when the face or the angle changes.
- The face is redrawn every frame, including when nothing changes.
- The canvas has no accessible name of its own. The app must describe the pupil's state in text next to it.
- `searching` is staged. No search runs.
- A tab's length is its scale, so a cut end is shallower on a short tab.
- The top of the hat leaves the canvas for a moment at the height of a hop.
- The stickers are drawn with the system's emoji font, so the same sticker looks different on another system. The flat drawing used without WebGL shows no accessory.
- The accessories were checked in headless Chromium only, with invented pupils: in the room from the front and from the back, on the shelf and on "Seu Conhecimento".
