# Pupilo for Android and iOS

An Expo app (SDK 58, Expo Router, React Native 0.88) beside the web app. It shares the web's code instead of copying it: the pupil record, the engine's lines and word lists, the levels, achievements, badges, map and transfer from `lib/`; the pupil's drawing, the map's layout and the insights summary from `components/`; and the design tokens from `app/tokens.css`. No web file was moved. The lesson and the exam call the web's own routes.

It has not been run on a simulator or a device yet: it was checked with the type checker and unit tests only.

## How it shares code

- `tsconfig.json` maps `@pupilo/*` to the repository root, and `metro.config.js` watches `../lib` and `../components` and resolves any package a shared file imports (`react`, `zod`) from the app's own `node_modules`.
- `src/shared.test.ts` walks the run-time imports of every app file and fails if one reaches `next`, `three`, `react-dom`, the model SDK, a `node:` module, or a shared module bound to the browser: `lib/storage.ts`, `lib/i18n.ts`, `lib/api.ts`, `lib/core/model.ts`, `lib/core/steps.ts`. For that, `lib/levels.ts` and `lib/achievements.ts` take `QUESTIONS` from `lib/pupils.ts` (the same 6) instead of from `components/room/useExam.ts`.
- The web keeps the lesson's logic inside `Room.tsx` and `useExam.ts`. The app has it as pure functions in `src/lesson/turn.ts` and `src/lesson/exam.ts`, with tests, in the same order and with the same fields; `src/lesson/useLesson.ts` calls them.
- The type checker follows the shared files' type imports into web code (`components/pupil/Pupil.tsx`, `lib/core/model.ts` and others), so `npm run typecheck` here needs the root's `node_modules` too. `src/web.d.ts` declares the web's CSS modules and Node's types for that.
- `src/theme/tokens.ts` is generated: never edit it. `npm run tokens` writes it from the first `:root` block of `app/tokens.css` and the `--stationery-*` variables of `components/stationery/Stationery.module.css`, with `light-dark()`, `var()` chains and `color-mix(in oklch, …)` resolved for each scheme by `src/theme/css.ts`. Left out, since React Native has no equivalent: the font stack, `--text-scale`, the `[data-pupil]` and `.stage` blocks and the media query. Text sizes keep their base px, and `clamp()` its minimum. The shadows are kept as CSS strings, which only the new architecture's `boxShadow` reads, and tracking (`em`), leading (a multiplier) and the easing curves are emitted as they are, which no React Native style takes; no screen uses any of them yet.

## Run it

```bash
npm install            # in the repository root: the shared code's types
cd mobile && npm install
cp .env.example .env   # then set EXPO_PUBLIC_API_URL, e.g. http://<this Mac's LAN address>:3000
npm start              # Expo dev server; press i or a, or scan with a development build
```

The lesson, the first fact and the exam call `EXPO_PUBLIC_API_URL/api/*`: the web app's `npm run dev` on the same network, or a deployment. Without it every send fails and the message goes back to the field. A phone cannot reach `localhost` on the Mac; the iOS simulator can.

🤔 Every native module it uses (`expo-sqlite`, `expo-localization`, `expo-haptics`, `expo-symbols`, `expo-speech`, `expo-crypto`, `expo-sharing`, `expo-document-picker`, `expo-file-system`, `react-native-svg`) ships in Expo Go, so Expo Go may open it without a development build; that has not been tried.

Checks:

```bash
npm run typecheck      # in mobile/
npm test               # in mobile/: runs the mobile tests with the root's Vitest
```

The root `npm test` and `npm run lint` cover `mobile/` too. The tests need the app's packages installed, since `mobile/tsconfig.json` extends `expo/tsconfig.base`, so CI runs `npm ci` in `mobile/` as well.

## What it does

| Part | State |
| --- | --- |
| Tab bar | The platform's own (`expo-router/native-tabs`), with the web phone bar's four places: Prateleira, Pupilos, Progresso, Ajustes. SF Symbols on iOS; on Android, Material Symbols from the font `expo-symbols` loads from `@expo-google-fonts/material-symbols`, whose files do not name their style (Rounded or not), not the paths in `components/symbols.ts`. |
| Icons | `src/ui/Icon.tsx` draws, with `react-native-svg`, the web's own Material Symbols Rounded from `components/symbols.ts`, as the lesson's "…" does; the tab bar keeps the platform's symbols. |
| Language | `useText` with the same `{ pt, en }` contract as `lib/i18n.ts`. The default is the device's language, through the web's own `parsePreferences`. Every route call sends the `locale`. |
| Theme | System, light or dark from Ajustes, applied to the screens and, through `Appearance.setColorScheme`, to the native views. |
| Storage | `src/store.ts` ports `lib/storage.ts` to `expo-sqlite`'s synchronous key-value store, with the web's keys, the voice's `pupilo.muted` included. The example pupils are placed once and follow the language until changed. |
| Shelf | Every pupil not archived on a wooden board, two to a row, and "Novo pupilo". With no pupils at all, the web first run's three lines and "Começar". |
| New pupil (`/create`) | The web's first run and "Novo pupilo" as one flow: name and colour; topic, with the suggested topics of the study areas, the obscene-topic refusal, which exam round 1 uses and, optionally, how much the user knows; the first fact through the `notes` route, saved with `firstLesson`; then the notebook and what the examiners do. A blank notebook is one tap away. |
| Lesson (`/pupils/[id]`) | Sends each message to `turn` and shows its steps as they stream: a noted fact is saved at once, with a success haptic, the same for a right and a wrong fact. A long paste (one change of 20 characters or more) asks for the user's own words, with no route call. A failed send puts the message back in the field. An examiner visits after every fifth turn that taught a fact. The open doubt waits above the field with the facts the pupil used, to be explained (sent with `doubt`) or asked again. Replies are read aloud with `expo-speech` when the voice is on. |
| Exam | "Testar": the next round or a repeat once an exam was taken, the user's guess of the score or Skip, then `answer-key` and six `exam` streams, with the live question and its trail, each graded question saved as it comes, and the result. Questions show who asked, the question, the pupil's answer and the verdict; never the criterion or a right answer. "Parar" aborts. |
| Pupil | The drawn pupil, `pupilMarkup` from the web through `SvgXml`, with the face and hop of each event and its hold from `components/pupil/reactions.ts` (`src/pupil/character.ts`, tested); the hop stays still under the system's reduced motion. The halo, blurred with a CSS `filter`, is left out. No items, seals or idle animations. |
| Notebook (`/pupils/[id]/notebook`) | Facts, guesses with their facts, and sources; exams by round, open doubts and the examiners' questions by what happened to them, and "Ensinar de novo do zero"; the map, with the web's own layout drawn by `react-native-svg`. |
| Pupil menu ("…") | Rename (16 characters), export, archive or unarchive, delete after a confirmation. |
| Progresso | The user's own pupils only: title and the next step, the numbers, each pupil's level, achievements with what the next tier takes, badges earned. One page, not the web's five. |
| Ajustes | Language, theme, the pupil's voice, study areas, and "Seus dados": each pupil exported in the web's file format through the share sheet, a file imported under a new id, and erase all after a confirmation. |
| Icon and splash | Expo's template images, with the page colour as background. |

Not in the app yet, all on the web: drawings ("Modo desenho"), dictation (a pupil taught by speaking counts as typed), the source search, the badges' items on the pupil and the "Insígnia" lines after an exam, the achievement moment, the diploma, the review card and cover flow on the shelf, the class exam by link, the teacher's sheet, "Como funciona" and its demo, text size, and the 3D pupil.

## Decisions left for the owners

- **Expo or native for Apple's on-device model.** The routes call Claude from the server. If the pupil should ever run on Apple's on-device model, that is a Swift API: Expo would need a native module for it, while a SwiftUI app would call it directly and lose Android. This pass assumes the server routes stay.
- **The server's address.** The app calls `app/api/*` at `EXPO_PUBLIC_API_URL`. Which deployment it points to in a store build is open. The routes hold no session and check no origin, so a native client needs nothing from them; their rate limit counts requests per IP address, the app's like a browser's.
- **Bundle identifiers, icon and store names.** `app.json` has none for iOS or Android yet.
- **Sharing more code.** `src/store.ts` duplicates `seed` and `inLocale` from `lib/storage.ts`. Moving them into a pure module both apps import would change a web file, so it waits for the owners' OK.
- **The 3D pupil.** It uses three.js 0.128 on a canvas; on a phone it would need `expo-gl`. Only the drawn style is here.
