# goo-mobile — agent guide

The GoO mobile app (Expo, React Native, TypeScript, Expo Router).

## Code standard

The **`expo-react-native`** skill is the code standard for this repo. It wins over any other
skill or doc on disagreement, including this file and the Expo companion skills.

Companion skills, installed globally (never copied into this repo):
`expo-overview` and the other `expo/skills`, `react-native-best-practices`,
`upgrading-react-native`, `github-actions`, `react-native-testing`,
`vercel-react-native-skills`. Install or update them as the `expo-react-native` skill says.

Expo ships breaking changes every SDK: read the docs for the SDK in `package.json`
(`https://docs.expo.dev/versions/v58.0.0/`), not `latest`.

## Commands

```bash
npm run typecheck    # tsc, strict + noUncheckedIndexedAccess
npm run lint         # expo lint (eslint-config-expo + prettier)
npm test             # jest-expo + React Native Testing Library
npm run e2e          # Maestro flows in .maestro/, on a development build
npm run api:gen      # Orval client from goo-api's OpenAPI document into src/api/generated
npm run build:android:prod   # local builds on the Mac (also :staging, build:ios:*), see docs/build-android-production.md
npx expo install <package>   # never plain npm install: versions must match the SDK
```

A change is ready only when typecheck, lint and test pass.

## Variants and builds

- `APP_VARIANT` = `development` | `staging` | `production` (see `app.config.ts`).
  Identifier `rentals.goo.app` in production, `.staging` / `.dev` suffix elsewhere.
- `eas.json` profiles: `development` (dev client), `preview` (staging, internal),
  `production` (stores). Each profile reads its EAS environment (`development`, `preview`,
  `production`) for `EXPO_PUBLIC_API_URL` and the Firebase files.
- `testflight` profile: the store app (`rentals.goo.app`, production Firebase files) talking to
  the staging API, while production still runs the old API (Shallmar, 3/12). Channel `testflight`.
- EAS Update channels `staging` and `production`, runtime version policy `fingerprint`.
- Never run a production build, `eas submit`, or an update on the `production` channel
  without Shallmar's explicit approval.

## Secrets

Nothing secret in the repo: no `.env`, keys, IPs or Firebase files.
`google-services.json` and `GoogleService-Info.plist` are EAS **file** environment variables
`GOOGLE_SERVICES_JSON` and `GOOGLE_SERVICE_INFO_PLIST`. `EXPO_PUBLIC_*` values are public.

## API client

`src/api/generated/` is produced by Orval and never edited by hand. Default input:
`../goo-api/openapi.json`; override with `OPENAPI_INPUT=<file or URL>`.
All calls go through `src/api/fetcher.ts`.
Errors become `ApiError { status, code, message }`; match on `code` (the API's
ErrorMessages key, or `NETWORK_ERROR`, `TIMEOUT`, `UNKNOWN_ERROR`), never on `message`.

## Layout and tests

- `docs/file-map.md` maps each spec section to the files it owns. A step fills only its
  section's files; a new file is added to the map in the same change.
- Tests mock the API with MSW (`src/test/server.ts`, handlers in `src/test/handlers/`, data in
  `src/test/factories/`). Unhandled requests fail the test. Handlers return the contract's
  envelope through `ok()` and `fail()` from `src/test/envelope.ts`.
- Jest uses `jest/environment.js` so MSW sees Node's `fetch` instead of Expo's.
