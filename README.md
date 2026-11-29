# goo-mobile

GoO mobile app, version 2.0.0 (Expo SDK 58, Expo Router, TypeScript).

## Start

```bash
npm ci
cp .env.example .env.local   # fill EXPO_PUBLIC_API_URL
npx eas-cli@latest build --profile development --platform android   # or ios, once per native change
npm start                    # then open the dev client
```

The app runs on a development build (dev client), not Expo Go.

## Checks

```bash
npm run typecheck && npm run lint && npm test
```

See `AGENTS.md` for variants, EAS profiles, the API client and the secrets rules.
