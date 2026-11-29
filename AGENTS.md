This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Banter project rules

Read `PLAN.md` first. It holds the product plan, the phases, the verified risks and the working agreements.

```bash
npm run check          # typecheck + lint + unit tests. Must pass before a phase is called done
npm run test:db        # applies supabase/migrations to a throwaway local Postgres and checks the access rules
npm run ios            # build and install the development build on the iOS simulator
npm start              # dev server for the development build
source scripts/env.sh  # Java 17 and Android SDK paths (needed for Maestro and Android builds)
npm run e2e            # offline Maestro flows in .maestro/ (simulator booted, dev server running)
npm run e2e:live       # Maestro flows against the real Supabase project; starts its own production-mode server
npm run lines -- samples/   # run sample screenshots through the generation engine (needs keys.local.json)
npm run db:prompts     # write supabase/paste-prompts.sql from src/engine/default-prompts.ts
npm run ota -- "what changed"   # check, then send the JavaScript to installed builds over the air (preview channel)
```

- Colours come only from `useTheme()`. Colour values are written only in `src/theme/`; lint fails anywhere else.
- Build screens from `src/components/ui` and the `spacing`, `radius` and `typography` tokens. The parts: `Screen` (with `footer` and `fill`), `ScreenHeader`, `AppText`, `Button`, `IconButton`, `BarButton`, `Icon`, `Chip` (with `onLongPress`), `IconChip` (a pill of icon-only buttons), `ChipRow`, `SegmentedControl`, `OptionList`, `Card`, `ListRow`, `Avatar`, `Banner`, `Sheet`, `Dialog`, `TextField`, `EmptyState`, `FadeIn`, and `useToast()`.
- Icons come only from `Icon` (`src/components/ui/icon.tsx`, built on `expo-symbols`). Add a name there, with both the iOS and the Android symbol; do not use `@expo/vector-icons`.
- Colours with a meaning: `info`, `warning`, `success`, `danger`, each with a `…Soft` background. Use `Banner` for notices instead of red text on a card.
- The keyboard: `Screen` and `Sheet` keep fields and the footer above it on both platforms (`KeyboardAvoidingView` with `behavior="padding"`). Android no longer does this by itself (Expo apps are edge to edge), so any other keyboard-avoiding view needs a `behavior` on Android too. Check keyboard changes on the Android emulator: iOS hides this kind of bug.
- The tab bar is `Tabs` from `expo-router/js-tabs` (the `expo-router` export of `Tabs` is deprecated in SDK 58). Tab screens pass `edges={['top', 'left', 'right']}` to `Screen`.
- Screens are components in `src/components/<area>/`; files in `src/app/` only read route params and render them. That is what lets the screens be unit tested.

## Layout rules (PLAN.md, Phase 5.5)

Do not add a feature by appending another block to an existing screen. Decide where it belongs first.

1. One job per screen.
2. Lists scroll; nothing else should need to. A screen that is not a list fits on one phone screen (`<Screen fill>`); a longer form is split into steps.
3. The main action is pinned to the bottom (`<Screen footer={…}>`). Exception: the sign-in screen, a short form centred under the logo with its button under the fields (the user's choice, 2026-11-26).
4. Detail is one tap deeper, not unfolded in place: a list shows short rows, a row opens its own screen.
5. A rarely changed choice is one `ListRow` showing its value, and opens a `Sheet`.
6. Small edits and confirmations happen in a `Sheet` or a `Dialog`. Deleting and signing out always ask first.
- Never commit keys, `.env` files or anything in `samples/`.
- **EAS only through `npm run eas -- <command>`** (`scripts/eas.sh`), never `eas` or `npx eas-cli` directly: this Mac's own Expo login is the user's work account and must never be used for Banter. The wrapper uses the personal token in `expo-token.local`, a separate settings folder (`.expo-home`), and stops if the token is the work login. `npm run eas:setup` links the project and sets the Supabase values once.
- Updates over the air (EAS Update): `npm run ota` (`scripts/ota.sh`), never `eas update` by hand. Builds take updates by runtime **fingerprint**: a change to native code (a library with native code, `app.json` plugins or permissions, the Expo SDK) needs a new build, and an update made after it reaches no older build. Expo also hashes `.gitignore` into the fingerprint: any edit to it needs a new build too (2026-11-28, an update went out that no phone could take). Ignore local-only files in `.git/info/exclude` instead, and check before sending: `npx @expo/fingerprint fingerprint:generate --platform android` must give the runtime of the phone's build. Read expo-updates only through `appInfo()` (`src/feedback/app-info.ts`, a guarded `require`): importing it directly crashes development builds made before it was added.
- "Focus on" (Generate): one to three focuses (`PromptInput.focus`, a list), picked in a tap from the row of pills under the tones; the "Focus on" chip at its start opens the sheet that adds pills and removes one held. Story reply and Opener need a focus ("Get lines" reads "Pick a focus first"); Reply does not (`focusRequired`, `src/generate/session.ts`). With a focus a set has seven lines: six about it (two focuses: three each; three: two each) and one of the AI's own, about her surroundings (in Reply, its own pick); without one (Reply only), three as before. The user chose this on 2026-11-28. The pills are the user's (`focus_pills` in the profile settings, Banter's defaults until changed). The focus is a section of the request built from code (`src/engine/prompt.ts`), after everything else that sets a number of lines, plus a line in the final check. It never lifts a limit: her body stays off limits with anyone. Judge changes with `npm run lines -- <file> --focus "her hair" --context stranger`.
- Thumbs-down offers exactly four reasons, the user's own (2026-11-28): "Too generic", "Not relevant", "Too cringe" and "Something else", which asks for his words (`lines.feedback_note`). The older reasons stay valid for lines marked before. The mark is saved at once; when the sheet closes, it is also sent as a ticket (`where: 'thumbs-down'`, the line with its reason and note, the set, the screenshot), once per change (`DislikeSheet`). Keep UI words simple: the user did not know what "too tame" meant.
- The quick questions on Generate (`src/generate/quick-questions.ts`) map answers to the Guide's best setups (`src/components/guide/guide-content.ts`). When the Guide, the tones or the "How you know her" rules change, change both together.
- A line can be reported on its own: the flag on its card (Results) opens `ReportLineSheet`, and the ticket's context then has `line` (its position, text, hook, move) next to the whole `set`; `npm run tickets` prints it. Both report paths send through `sendFeedback` (`src/feedback/send.ts`).
- Feedback tickets: when the user gives an email, run `npm run tickets -- <email>` (add `--json` for the request as sent) and read the saved screenshots and the user's pictures in `tickets.local/`; resolve with `npm run tickets -- --resolve <id> "what was done"`. The admin login lives only in `admin-account.local.json`. A new table needs `revoke all ... from anon, authenticated` before its grants: Supabase gives new tables every right by default, so column grants alone restrict nothing.
- Made-up keys in tests and flows must look fake (`fake-gemini-key-for-tests`), never like a real key. GitHub flags key-shaped strings even when they are invented; `scripts/__tests__/no-key-shaped-strings.test.js` fails the check if one appears.
- Database changes go in a new file in `supabase/migrations/`, with checks added to `supabase/tests/access_test.sql`. Every table needs row-level security.
- Only the Supabase publishable key belongs in the app. Never a secret key.
- `src/engine/` must stay free of React Native imports: the command-line tool runs it in Node.
- Default prompts live in `src/engine/default-prompts.ts`. After changing them, raise `DEFAULT_CORE.version` if the core changed and run `npm run db:prompts`.
- Tones, modes and core rules come from `usePrompts()` (`src/prompts/`): Supabase's defaults when they are at least as new as the app's, else the app's copy, with the user's own tones on top. Screens and `use-generate` must not read `DEFAULT_TONES`, `DEFAULT_MODES` or `DEFAULT_CORE` directly. A tone is identified by `Tone.key` (the default tone's id, or the row id of a tone the user made).
- How bold lines may be depends on "How you know her" (core rules, version 9, the user's choice on 2026-11-28): a stranger may get a light, respectful word on her hair, face, eyes, smile or makeup, never her body, and no innuendo; Know her / Already talking may get confident compliments and heat. Rule 1 says this holds "whatever the tone says", because the user's tuned tones still say otherwise.
- Line quality (core rules, version 9) rests on named moves, chosen to fit the tone (three lines: three different moves; longer sets: never the same move twice in a row), and each built-in tone names its moves. From real use (2026-11-28): every tease flatters her or is on him, never calls anything of hers bad; a joke about an object still says something good about her; no threats; only what is clearly there; on a story, the line under her name is the song or place, and the bubbles at the bottom left are other people's comments, never used; simple everyday words. Words that sound like an AI, and "banter" (the app's name), are listed once in `AI_WORDS` (`src/engine/default-prompts.ts`) and used by the rules, by the final check that `buildPrompt` adds from code at the end of every request, and by the parser, which drops a line that uses one anyway (definitely, basically and officially are taken out instead). Never quote a bad joke in the prompt as an example of what to avoid: models then write it more often (measured 2026-11-28: "posing harder than you", "one star", "zip code"). Jokes like that go in `REPORTED_PHRASES` instead, which only the parser sees. The parser also drops a line that says "she" (lines talk to her), and `generate` drops a line that repeats one of his liked lines. Judge any prompt change by running `npm run lines` on real samples before and after, not by reading the prompt. Some limits hold for every tone and context: no specific body parts, no rating her body, nothing crude, nothing explicit unless she is already there in the chat, no pressure, never chase after silence, the under-18 stop. Do not weaken those.
- Compliment and a question (core rules, version 10, the user's idea on 2026-11-28): a plain compliment gets "thanks" and the chat stops, so warm tones pair a compliment with an easy question about the same thing (an either/or, or a guess she can correct), never an interview question. The final check asks for it in about half the lines when the tone is named Flirty, Sincere, Confident or Casual, or has "compliment" in its name (`asksBack` in `src/engine/prompt.ts`; by name, because the user's tuned copies keep Banter's names but not its newer wording). Not in Funny, Teasing, Spicy or Mysterious: their jokes, dares and hints get the reply. A longer set may have up to half its lines as questions.
- "Tune my tones" (`src/engine/tune-tones.ts`) rewrites only Banter's built-in tones, always from Banter's own wording (`Tone.defaultDefinition`), never the user's own tones. Save several tones with `saveToneDefinitions` (one state update), not `saveToneDefinition` in a loop.
- "Turn up the heat" (`src/engine/prompt.ts`, `DIRECTION`) escalates one step at a time and reads her first; keep its limits: suggestive not explicit unless she went further, back off when she is cold, clean with a stranger.
- "Personalise for me" (`src/engine/personalise.ts`) sends text only: no screenshot, no usernames, not the user's name or city. Keep it that way.
- A request can carry several images (`images` on the adapter request; `requestImages()` in `src/engine/adapters/http.ts`); every adapter sends them in order, and `image` alone still works. "Learn from an example" sends up to `MAX_EXAMPLE_IMAGES` (3) screenshots in one request.
- Provider requests must keep `store: false` (OpenAI, Gemini). Never send temperature or other sampling settings to Claude. Groq and OpenRouter (`src/engine/adapters/chat-completions.ts`) reject fields they do not know: send only what that file sends.
- Speed (measured 2026-11-28): thinking models were the slow part (Gemini Flash 25–30 s, the free Nemotron 40–60 s, for a few short lines). Gemini gets `generation_config.thinking_level: 'low'` (Flash-Lite is left at its own minimal; "minimal" is not accepted by 3.8 Flash or Gemini 4), OpenRouter `reasoning: { enabled: false }`: both answered in 3–4 s. A model gets 30 s when another is waiting in line (`TIMEOUT_WITH_NEXT_MS`). Measure a change with a timing run before keeping it; Groq's free tier allows about one request of this size a minute.
- Which model goes first is `models.rank` (1 is best), across all providers. A key with no model is Automatic: all its provider's models, best first. A limit rests one model (`api_keys.model_limits`); only no credit or a rejected key changes the key's status.

## Maestro on iOS: things that cost time

Maestro reads the accessibility tree, which does not know what is actually covered or clipped. Each of these looked like an app bug and was not:

- **Keyboard covers a button:** Maestro still reports the button as visible and the tap lands on a keyboard key. Run `common/close-keyboard.yaml` after typing, before tapping anything lower on the page.
- **Field hidden behind the top of the scroll area:** `scrollUntilVisible` with `direction: UP` returns at once and the tap misses. Use `common/scroll-to-top.yaml` to go up; use `scrollUntilVisible` only to go down.
- **Tap during scroll momentum:** it stops the scroll instead of tapping. Put `waitForAnimationToEnd` after every `scrollUntilVisible`.
- **Tappable card with a label:** its child texts are not in the tree. Assert on the card's `id` and state instead.
- **iOS prompts:** "Open in Banter?" after `openLink` and "Save/Update Password?" after typing a password cover the screen. `common/accept-open-link.yaml` and `common/dismiss-password-prompt.yaml` handle them.
- **`launchApp` with `clearState`:** reopens the Expo dev menu over the app. Use `common/ensure-signed-out.yaml` to get a clean start instead.
- **Secure text fields** are blank in screenshots. That is iOS, not an empty field.
- **Dev server:** start it without `CI=1`, or code changes are not picked up.
- **A tap that "COMPLETED" but did nothing, in development mode:** about one live run in three lost the first tap on Results after the lines arrived (2026-11-26). The tap never reached the app: no touch event at all, nothing on screen in a recording. It did not happen in 8 runs with the app's code in production mode. It was not the screen transition, vibration, a remount or a visible overlay; the exact cause in the development build is not known. So `npm run e2e:live` runs against its own production-mode server on port 8082 (`expo start --no-dev --minify`), started and stopped by `scripts/e2e-live.sh`. The offline flows need development-only screens and use the dev server on 8081. If this shows up in an offline flow, rerun before changing app code.
- **Which server a flow uses:** `common/open-app.yaml` reads `METRO_PORT` (default 8081).
- **`ListRow` is a tappable card with a label**, so the pitfall above applies: its subtitle's `testID` is not in the tree. The row's label is "title, value, subtitle"; assert on the row's `id` with `text: ".*what you expect.*"`.
- **A `ListRow` with `actions`** (the key rows with up and down arrows): the row's `id` is on its tappable part, and each action button keeps its own `id` beside it.
- **A button in a sheet, after typing:** the simulator's keyboard can slide up a moment after the typing, and the sheet moves with it. Maestro then taps where the button was and hits the space bar (seen 2026-11-26: a trailing space in the field, the sheet still open). Use `common/tap-after-typing.yaml` with `ID`, which waits, taps, and taps again if the button is still there.
- **Replacing the text in a multi-line field:** a tap puts the cursor mid-text, so `eraseText` leaves the rest. `longPressOn` the field, tap "Select All", then `inputText`.
- **The theme is remembered on the simulator** (phone storage), and a signed-in profile's theme wins when it loads. A flow that needs a certain theme must set it; `foundation.yaml` starts and ends on Midnight Plum.
- **"Use latest" picks the newest photo by when it was taken, not when it was added** (2026-11-26). `simctl addmedia` of an older sample does not make it the latest. To test with a specific picture, give it a newer taken time first.
- **A line card's label is "text, caption"** (the hook, or who a saved line was for). Match lines by the start of their name (`name: /^Casual one/`), and in flows with `text: ".*…*"`.
- **Sheets and dialogs** are React Native `Modal`s. Their content is in the tree while open; close a sheet with `sheet-close`. On iOS the screen behind an open sheet is not in the tree, so a wait for something behind it fails: wait for the sheet, close it, then check the screen.
- **The quick questions** open over Generate as soon as a chosen screenshot is ready. After "Use latest", flows about something else run `common/skip-quick-questions.yaml` (waits, closes them, waits for the preview) instead of waiting for `screenshot-preview`.
- **Story reply and Opener need a focus** before "Get lines". Flows run `common/pick-focus.yaml` first: it picks "the place" in the Focus sheet (the row of pills on Generate scrolls sideways, so a pill can be out of view there), and the set's heading then ends in "· About the place".
- **The first launch of a fresh development build** opens Expo's developer menu over the app (Reload, Go home…), and a tap can land on Go home. If a flow ends up on the dev launcher's home screen, run it again.
- **Flows that seed a real key** (`live/generate.yaml`, `live/history.yaml`) remove the key and the saved history in `onFlowComplete`, which runs even when the flow fails. Keep it that way: a failed run must not leave a real key in a test account.

When a flow fails, read the failure screenshot and the `screen-hierarchy` JSON under `.maestro/artifacts/<run>/` before changing app code.
