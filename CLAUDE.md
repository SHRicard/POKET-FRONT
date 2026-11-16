# useTeam Pocket — mobile app

@AGENTS.md

## Purpose

Mobile client of an AI voice-notes assistant. Users capture audio with a voice-recorder device
(BLE), the phone microphone or by importing files; the backend transcribes it with speakers,
summarizes it with templates, extracts tasks, builds mind maps and answers questions about the
recordings. This repository is only the app; the backend lives in `../USETEAM-POKET-BACK`.

- Code, identifiers and comments: **English**.
- User-facing copy: **Spanish and English**, in `src/shared/strings/es.ts` (reference) and `en.ts`
  (same keys, enforced by the `Strings` type). Read it through `strings.x.y` from
  `@/shared/strings`, which always returns the current app language. Never hard-code UI text in
  components, and never copy `strings` values into module-level constants (they would not follow a
  language change): use a function such as `const getTabs = () => [...]`.
- App language: Settings → "Idioma de la app" (automatic = phone language via `Intl`, or fixed).
  `PreferencesGate` loads it (and the theme) at startup and remounts the screens when it changes; dates use `getLanguage()` as the locale.
- The product name is "useTeam Pocket" (`appName` in `shared/strings`). Do not introduce device brand names in UI copy.

## Tech stack

| Concern | Choice |
|---|---|
| Runtime | Expo SDK 58, React Native 0.88 (new architecture), React 19, React Compiler enabled |
| Language | TypeScript strict (no `any`) |
| Navigation | `expo-router` (typed routes): `Stack` + `Stack.Protected`, JS `Tabs` from `expo-router/js-tabs` |
| Server state | Redux Toolkit + RTK Query (`injectEndpoints` per feature, tag-based invalidation) |
| Client state | Redux slices; feature slices are injected lazily with `combineSlices` |
| Platforms | The app runs on Android and iOS only. The web build is a single page that says so (`index.web.tsx` → `features/mobile-only`): none of the app's routes, session or device code is bundled for the web |
| Session | `expo-secure-store` |
| Google login | `@react-native-google-signin/google-signin` (native; ID token → `POST /auth/google`) |
| Audio | `expo-audio` (player and microphone recorder) |
| Calendar | `expo-calendar` (read-only, behind `features/calendar`) |
| Files / upload | `expo-file-system` (`File.digest`, `File.upload`), `expo-document-picker`, `expo-crypto` |
| Streaming | `expo/fetch` + own SSE parser |
| Devices | `react-native-ble-plx` behind `src/devices`; sync engine in `src/sync` (ledger on `expo-sqlite`) |
| Graphics | `react-native-svg`, `react-native-gesture-handler` v3 hooks, `react-native-reanimated` 4 |
| Icons | `lucide-react-native`, imported only through `@/shared/icons` (one module per icon) |
| Release build | `expo-build-properties`: R8 minify + resource shrinking on Android |

## Commands

```bash
npm install                 # install dependencies
npx expo install <package>  # add a dependency (never npm/yarn add)
npx expo start              # dev server (use a development build; BLE does not work in Expo Go)
npm run web                 # preview the web page ("this app is for phones")
npx expo run:android        # build + run the development build locally (run:ios on macOS)
npx tsc --noEmit            # typecheck  (npm run typecheck)
npx expo lint               # lint, including the architecture import rules
npm test                    # unit tests (jest)
npm run dead-code           # knip: unused files, exports and dependencies (config in knip.json)
```

Run typecheck and lint before declaring any task done, and `npm run dead-code` after removing or
moving code. Exports kept on purpose although nothing imports them (lazy `require`, hidden
features) carry a `@public` JSDoc tag with the reason.

Environment: copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`
(e.g. `http://192.168.1.10:3000/api/v1`) and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (the backend's
`GOOGLE_CLIENT_ID`; empty hides the Google button). Optional: `EXPO_PUBLIC_PLAY_STORE_URL` /
`EXPO_PUBLIC_APP_STORE_URL`, the download buttons of the web page (empty hides each one). They are
embedded in the bundle: no secrets.
Android package / iOS bundle ID: `com.useteam.pocket` (registered in Google Cloud with the SHA-1).

## Architecture: screaming architecture

Top-level folders are named after **business domains**, not technical layers.

```
index.ts                  native entry: `import 'expo-router/entry'` (`main: "index"` in package.json)
index.web.tsx             web entry: renders only `MobileOnlyScreen` (Expo picks the entry by platform)
src/
  app/                    expo-router routes. THIN: a route file only imports a screen from a
                          feature and exports it. Layouts hold the navigators and the auth guards.
    _layout.tsx           providers + root Stack (guards by session)
    (auth)/               login, register
    (tabs)/               index (Grabaciones), tasks, ask, device, settings
    recording/[id].tsx    recording detail (optional ?t=<seconds> to start playing there)
    templates.tsx, trash.tsx, device.tsx, ai-connections.tsx, calendar.tsx, integrations.tsx
    +not-found.tsx        404 for a link to a screen that does not exist (outside the session guards)
  features/<domain>/      one folder per domain (see below)
  shared/                 cross-domain code only
  devices/                device layer: RecorderAdapter, BLE transport, text protocol, simulator
  sync/                   sync engine: planner, ledger, SyncEngine
```

### Features

Each feature owns its `api/` (RTK Query endpoints), `components/`, `hooks/`, `screens/`,
`model/` (pure logic, unit-tested), optional `services/`, `types.ts` / `constants.ts`, and a
public `index.ts`.

| Feature | Owns |
|---|---|
| `auth` | login / register screens, sign-in / sign-up / sign-out, Google sign-in (`services/google-sign-in.ts`) |
| `recordings` | library list (search, favorites, day groups, polling), import, phone-mic recording (hidden today: its entry points are commented out, marked `PHONE-MIC (hidden)`), the 3-step upload flow (`upload/`), recording detail screen |
| `player` | audio player hook (`PlayerController`) and transport bar |
| `transcript` | segments list, playback sync, speaker rename, text edit, retranscribe |
| `summary` | summary versions, key points, "Resumir con…", copy / share |
| `templates` | system + custom templates, section editor, template picker |
| `tasks` | action items list (global and per recording), optimistic mutations |
| `chat` | global and per-recording chat, SSE streaming, sessions, citations |
| `mindmap` | mind map generation, own tree layout, SVG canvas with pan / zoom, Markdown export |
| `device` | device screen and the floating one-tap connect + sync button (over every tab, hidden without a reachable linked device); the ONLY place that wires `src/devices` and `src/sync` to the app. The device session is closed automatically when the user session ends (`services/device-session.ts`) |
| `settings` | user settings, language picker |
| `trash` | recycle bin |
| `ai-connections` | "Conexiones con IA" (Ajustes): MCP server URL to paste in Claude / ChatGPT, approval of a pending connection with the code shown in the assistant's browser page, connected assistants with revoke. The OAuth + MCP server lives in the backend (`ai-connections/`) |
| `calendar` | "Calendario" (Ajustes): links each recording to the meeting of the phone calendar (Google, Outlook / Exchange, iCloud accounts synced on the phone) running when it was recorded, via `expo-calendar` (the app only reads; on Android the module needs READ + WRITE_CALENDAR granted together, so do not block `WRITE_CALENDAR`). The upload flow sends the matched event (`findMeetingForRecording`); the detail screen shows it and can find / unlink it (`lookUpMeeting`). Only the main calendar of the checked accounts is read: the profile e-mail by default, other accounts of the phone added by hand. The screen shows today's agenda of those accounts (the meeting a recording made now would link to). Per-device preference (on / off + accounts) in `preference-storage` |
| `integrations` | "Integraciones" (Ajustes): export of processed recordings to Notion, Google Drive and OneDrive (OAuth in an in-app browser via `expo-web-browser`, `useProviderConnect`, return deep link `useteampocket://integrations`; Notion: destination page; Google Drive / OneDrive (`FolderExportCard`): one Google Doc / Word document per recording in the "useTeam Pocket" folder; automatic export after the summary; "Enviar a Notion / Google Drive / OneDrive" in the recording menu). The OAuth + writing live in the backend (`integrations/`) |
| `guide` | "Guía paso a paso" (Ajustes → Ayuda): opens each tab, dims the screen around one element (spotlight hole) and explains it in a speech bubble. Elements are marked with `SpotlightTarget` / `useSpotlightTarget` (`shared/ui/spotlight.tsx`, ids in `SpotlightIds`); settings rows scroll into view through `SpotlightScrollView`. Steps whose element is not on screen are skipped. Each bubble is read aloud (speaker button to mute) from MP3 clips bundled with the app (`assets/guide-voice/<lang>/`, `model/guide-voice-clips.ts`), generated once with `npm run guide:voice` (ElevenLabs; the key is read from the backend `.env`, never bundled). Run it again after changing a guide text: a test fails while a clip does not match its text, and the app falls back to `POST /speech` (backend) for that step. |
| `not-found` | the 404 screen (`app/+not-found.tsx`): brand wordmark, "Código de error 404" over the brand shield as a watermark (`BrandMark` from `shared/ui` with a solid color), and shortcuts to the four tabs that replace the 404 (going back does not return to it). Test it with `adb shell am start -a android.intent.action.VIEW -d "useteampocket:///no-existe"` (three slashes: with two, the first word is a host, not a path) |
| `mobile-only` | the only screen of the web build. Running in the browser was evaluated and ruled out (Bluetooth recorder, phone calendar, secure session storage), so the browser is not blocked: the page explains that decision and why, what the app does and how to start. Layout: brand logo on top, then three columns on wide windows (reasons · phone frame with a screenshot of the app, light / dark, over the brand shield · steps); on narrow ones (a phone browser) the steps come first. Buttons: "Abrir la app" (`useteampocket://`) on a phone browser and store buttons when their URLs are set. Language follows the browser (`followDeviceLanguage`, no preference storage on the web). Never imported by the native app |
| `tour` | one-time welcome carousel (9 pages: what the app does, capture, the tabs, a recording's detail, calendar + integrations, AI connections, Ajustes). Shown while the profile flag `tour_completed` is false; finishing or skipping sets it to true, "Ver el tour de la app" in Ajustes sets it back to false |

### Shared

| Folder | Content |
|---|---|
| `shared/api` | root RTK Query `api`, base query (bearer token, `{ data }` envelope unwrap, single-flight refresh on 401), `ApiError` helpers, `authorizedFetch` for streaming |
| `shared/store` | store, typed hooks, session slice + secure persistence, `rootReducer` for lazy slices |
| `shared/ui` | primitives: `Screen`, `Button`, `IconButton`, `Chip`, `Card`, `TextField`, `SearchField`, `Sheet`, `OptionSheet`, `DraggableFloatingButton`, `PromptSheet`, `ListRow`, `SegmentedControl`, `EmptyState` / `ErrorState` / `LoadingState`, `Markdown`, `ThemedText`... |
| `shared/theme` | design tokens (`Colors`, `Spacing`, `Radius`...), `useTheme` |
| `shared/icons` | the icons the app uses, each from its own lucide module. ESLint forbids the `lucide-react-native` root (it bundles ~2000 icons): add new icons here |
| `shared/strings` | UI copy per language (`es.ts`, `en.ts`), `strings` proxy, app-language preference |
| `shared/lib` | formatting, confirm / notify, share, markdown parser, error reporting |
| `shared/types` | `api.ts`: the API contract types (mirror of `../USETEAM-POKET-BACK/docs/api-contract.md`) |
| `shared/providers` | app-wide providers (store, gestures, navigation theme, session restore) |
| `shared/config` | environment access |

### Import rules (enforced by ESLint `no-restricted-imports`)

1. A feature is imported **only through its public index**: `@/features/<domain>`. Deep imports
   such as `@/features/tasks/components/task-row` are forbidden outside that feature. Inside a
   feature use relative imports.
2. `shared/**` never imports from `features/**`, `devices/**` or `sync/**`.
3. Only `features/device` may import `@/devices` and `@/sync`. The UI depends on
   `capabilities()`, never on a device model.
4. Route files in `src/app` contain no business logic, data fetching or styling.
5. Feature dependencies must stay acyclic. Current graph:
   `recordings → player, transcript, summary, tasks, mindmap, chat, calendar, integrations` ·
   `transcript → player, settings` · `summary → templates` · `settings → auth, templates, guide` ·
   `device → recordings, settings` · `tour → settings`.

### Data flow

```
UI ──► RTK Query hooks (features/*/api) ──► shared/api base query ──► backend
                      ▲ tag invalidation / optimistic patches

RecorderAdapter ─► SyncEngine ─► UploadPort ─► recordings/upload (3 steps) ─► backend
   (src/devices)    (src/sync)        └────── features/device/services ──────┘
```

- Every success response is `{ data, statusCode, ... }`; the base query unwraps `data`. Errors are
  normalized to `ApiError { status, code, message }`; show them with `getErrorMessage`.
- Upload flow (`features/recordings/upload`): SHA-256 → `POST /recordings` → `PUT upload.url`
  (native streaming upload) → `POST /recordings/:id/upload-complete`, each step retried with
  exponential backoff; `upload: null` means the audio already exists.
- While a recording has a `queued` / `processing` step the app polls every 4 s
  (`PROCESSING_POLL_INTERVAL_MS`).
- Chat answers stream over SSE (`features/chat/model/sse.ts`).

## Conventions

- Strict TypeScript, no `any`; validate / narrow unknown data at the boundaries.
- Small focused components and hooks; reuse `shared/ui` primitives instead of restyling.
- No hard-coded colors or magic numbers in screens: use theme tokens and named constants.
- Never swallow errors: show them (`ErrorState`, inline text, `notify`) or `reportError(scope, error)`.
- Every touchable has an accessibility label (`IconButton` requires one).
- Lists use `FlatList` / `SectionList` with stable keys and memoized rows.
- Feature Redux slices: `slice.injectInto(rootReducer)` + module augmentation of
  `LazyLoadedSlices` (see `recordings/upload/uploads-slice.ts`).
- With the React Compiler enabled, use `sharedValue.get()` / `.set()` (not `.value`) in Reanimated code.
- New API endpoint: add the types to `shared/types/api.ts`, inject the endpoint in the feature's
  `api/`, add a tag to `shared/api/api.ts` if needed, and update this file when the structure changes.
- Never create or edit `ios/` or `android/` by hand (Continuous Native Generation); native
  configuration goes in `app.json` plugins.
- Commits follow Conventional Commits.
