# Encore Sing-Along

Android-first concert companion for offline concert packs, synced lyrics,
on-demand recognition and anonymous nearby chat. The Android development scaffold is in place.

## Planned stack

Expo SDK 58 development build, React Native, TypeScript, Hermes, Expo Router,
SQLite/FTS5, Google Nearby Connections and a serverless ACRCloud proxy.
Use Jest and React Native Testing Library. See docs/02-plan.md and docs/adr/.

## Planned module map

- app/ holds routes and screens.
- src/ holds packs, downloads, sources, credits, artists, db, search, lyrics, recognition and chat.
- modules/nearby/ adapts Google's Android SDK.
- proxy/ signs cloud recognition requests.
- tests/ holds fixtures, integration tests and device scripts.

## Commands

Verified with Node 26.13.0, npm 11.20.0, Expo 58.0.26 and React Native 0.88.1.
Dependency versions are recorded in the npm v3 lockfile.

- `npm ci --offline --no-audit --no-fund` installs from the lockfile with a warm npm cache.
- `npm run lint` runs ESLint.
- `npm run typecheck` runs the strict TypeScript check.
- `npm test` runs the Jest smoke test.
- `npx expo prebuild --platform android --no-install` generates the Android project. Verified with EXPO_OFFLINE=1 in PowerShell.

Prebuild generated android.minSdkVersion=24 and hermesEnabled=true with
Gradle 9.4.1 and JDK 25.0.4.1 available locally. The merged Android
manifest and application launch on API 24 are pending verification.

## Rules

- Write or update a failing test before changing behaviour.
- Change only files allowed by the current ticket.
- docs/evidence/session-log.md and docs/evidence/screenshots/ may always be updated, in addition to a ticket's allowed files, for evidence only.
- Record an ADR before adding any new dependency.
- Keep secrets out of the app, bundled configuration, logs and repository.
- Always record provenance and credits for content and display them with that content.
- Make the smallest change that works.
- Use one ticket, one branch and one PR. Run Codex /review before merge.
