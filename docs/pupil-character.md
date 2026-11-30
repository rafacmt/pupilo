# The pupil character

Pupilo's character is a small 3D notebook that stands upright, with a face on its cover. This document is its contract: what each visible part means, which events it reacts to, and how the app drives it.

The first implementation is a prototype in [`prototypes/pupil-notebook`](../prototypes/pupil-notebook). The app uses a TypeScript port in [`components/pupil`](../components/pupil): `scene.ts` draws it with three.js from npm, `reactions.ts` holds the tables below, `Pupil.tsx` is the React component, and `stills.ts` draws the still images of the notebook modal and the diploma. The shelf, the review card and a pupil's header draw the pupil as a stationery notebook instead (`components/stationery/`, see the design system). The port keeps `setColor`, `setSections`, `react` and `dispose`, adds `capture` for still images, and leaves out `setExpression`, `setActivity` and the `reading` and `searching` activities, which no screen uses yet. Neither version calls a model or a server.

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
| Seals pressed into the cover | Achievements this pupil's record earns on its own, three at most, each with one ring per tier | `setSeals` |
| Grain, groove on the cover, page lines | Nothing. They make it read as a real notebook. | fixed |

The grain and the pressed groove are one bump map on the cover material, so they take the cover colour by themselves. Any future pressed or embossed detail should be added to that map, not drawn in a fixed colour. The achievement seals are: `pressSeals` (`components/achievements/seal.ts`) draws them into the same map, in one row under the face.

## The four tabs

A tab exists only when its section has content. Its length grows with the amount.

| Tab | Colour | Appears when | Full length at | Source in the app |
| --- | --- | --- | --- | --- |
| `facts` | blue | the user teaches the first fact | 40 | notebook entries the user taught |
| `guesses` | violet | the pupil keeps its first conclusion | 10 | notebook entries the pupil derived, each with the facts it came from |
| `doubts` | yellow | the pupil returns from an exam with questions | 6 | exam questions it failed and the user has not addressed yet |
| `exam` | green | the pupil has taken an exam | 6 | score of the last exam; `null` means no exam yet |

A newly created pupil is a plain notebook with no tabs.

## The blank notebook

Before a pupil exists, the first run shows a blank notebook: a closed notebook in the neutral `--pupil-blank` colour with no face. It is not a pupil yet, so it does not speak, has no expression and stands still: it does not breathe or lean toward the pointer. It means only that there is a notebook waiting to be written in.

The scene starts in this state with `asleep: true` (the `asleep` prop of `Pupil`). The event `pupil.awoke` ends it. It is emitted once, when the first run reaches the step where the pupil is named:

- the cover takes the chosen colour;
- the eyes open over 0.7 s and the face settles on `curious`;
- the notebook hops once.

Only after that does the pupil speak for the first time. With reduced motion the face appears at once and the bubble follows immediately. A notebook never goes back to sleep.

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
| `react(event)` | Tell the pupil something happened. It picks the expression, the hop and how long to hold it. This is the call the app should use. |
| `setExpression(name)` | Force an expression. For tools and tests. |
| `setActivity(name)` | `idle`, `reading` or `searching`. |
| `dispose()` | Stop the loop and remove the canvas. |

`PupilNotebook.EXPRESSIONS`, `PupilNotebook.EVENTS` and `PupilNotebook.SECTIONS` list the valid names. An unknown expression or event throws, so a typo fails loudly during development.

The user can drag the notebook to turn it and double-click to face it front. That needs no code from the app.

## Expressions

The face is two eyes and a mouth in one ink colour, printed on the cover. An expression is a set of numbers (eye size, top lid, lid tilt, cheek, glint position, mouth curve and width). Changing expression eases every number toward the new set, so one shape morphs into the next.

| Name | Reads as | Shape |
| --- | --- | --- |
| `attentive` | listening, at rest | round eyes, short smile |
| `understood` | "got it" | half-moon eyes, smile |
| `curious` | has a question | one eye larger, small round mouth |
| `confused` | two things do not fit | one eye half closed, mouth slightly down |
| `unsure` | "I don't know that yet" | eyes open, looking aside, small flat mouth |
| `thinking` | working something out | both eyes open, looking up and aside, small mouth off-centre |
| `focused` | concentrating before a test | both lids slightly lowered and level, looking ahead, small firm mouth |
| `proud` | did well | half-moon eyes, open smile |

## Activities

| Name | What happens |
| --- | --- |
| `idle` | Blinks, breathes, follows the pointer slightly. |
| `reading` | Lids lower in focus and the eyes run along a line and jump back, about 2.6 lines per second. |
| `searching` | A magnifier sits over one eye, which appears larger, and small web pages fly in and into the notebook. |

`searching` is staged. No search runs yet.

## Events

The app does not choose expressions. It reports what happened, and the table inside `pupil-notebook.js` decides the reaction. Changing how the pupil feels about an event is a one-line change in that table.

| Event | Emitted when | Expression | Hop | Holds |
| --- | --- | --- | --- | --- |
| `pupil.arrived` | the user opens a new pupil's room for the first time | curious, then attentive with a hop | yes | 1.8 s |
| `pupil.awoke` | the first run reaches the naming step: the blank notebook gets its face | curious, eyes opening over 0.7 s | yes, when the eyes are open | 1.8 s |
| `turn.waiting` | a request is in flight | thinking | | until the next event |
| `fact.added` | the note step stored a new fact | understood | yes | 1.6 s |
| `fact.removed` | the user asked to drop or replace a fact | attentive | yes | 0.8 s |
| `message.unclear` | the message taught nothing the pupil could note | confused | | 2.6 s |
| `question.asked` | the pupil asks why or how | curious | | 4 s |
| `question.answered` | the pupil answered a question or a request from the notebook | understood | | 1.6 s |
| `question.unknown` | the user asked something the notebook does not support | unsure | | 3 s |
| `guess.proposed` | the pupil offers a conclusion and asks if it is right | curious | yes | 5 s |
| `guess.confirmed` | the user said yes; the guess is stored | proud | yes | 2 s |
| `guess.rejected` | the user said no; the guess is dropped | unsure | | 1.8 s |
| `exam.started` | the exam begins | focused | | until the next event |
| `exam.answer.right` | an answer was graded right | proud | yes | until the next event |
| `exam.answer.wrong` | an answer was graded wrong, or the pupil abstained | unsure | | until the next event |
| `exam.passed` | the exam ended at or above the pass mark | proud | yes | 4 s |
| `exam.failed` | the exam ended below the pass mark | unsure | | 4 s |
| `source.reading` | the pupil and the user are reading a source | activity: reading | | until `rest` |
| `source.searching` | the pupil is looking something up | activity: searching | | until `rest` |
| `rest` | nothing is happening | attentive, activity: idle | | |

After the hold time the face returns to `attentive`.

`pupil.arrived` also plays the arrival: over 1.2 s the notebook rises from below the floor, turns a full circle to its resting angle and settles with a small overshoot; when the hold ends it hops once. With `prefers-reduced-motion` the notebook is simply in place.

The pass mark is 5 of 6, the same threshold the knowledge-leakage eval uses.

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
- What the pupil says on learning carries no verdict either. A lesson reply opens with a line from `NOTED` (`lib/core/lines.ts`), all of one kind ("Anotei.", "Tá no caderno.", "Tá, peguei."), picked by the turn number and never by what was taught; the surprise lines ("Nossa!", "Eita!", "Uau, isso é novo pra mim.") no longer open a reply. Any reaction the model writes is dropped from lesson replies, explanations and exam answers alike, so an exam answer never opens with "Ah, entendi!". When the checks cut everything the model wrote, the pupil quotes the user's last clause with a full stop, not "?!". When a new fact seems to disagree with an older one, the pupil does nothing special: both stay in the notebook as taught, it opens with its usual line and asks its usual question, and its face is the same as for any noted fact. The note model flagged such clashes from what it knows of the topic, 7 of 12 wrong facts against no right one (`experiments/tone.md`), so pointing them out would have told a wrong fact from a right one. When the user says a guess is wrong the pupil asks which of the facts it joined it misread, by number only.
- `prefers-reduced-motion` is respected: no hop, no breathing, no blink, no flying pages, and expressions switch without morphing.

## Limitations

- The face is a texture on the cover, so it disappears when the notebook is seen edge-on.
- Each live pupil opens its own WebGL context, and browsers allow only a few. The app shows at most one live pupil at a time; the still images are drawn by one shared scene.
- The face is redrawn every frame, including when nothing changes.
- The canvas has no accessible name of its own. The app must describe the pupil's state in text next to it.
- `searching` is staged. No search runs.
