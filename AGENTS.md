# Encore Sing-Along

Android-first concert companion for offline concert packs, synced lyrics,
on-demand recognition and anonymous nearby chat. The repository is at planning stage.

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

Fill in verified install, development build, lint, typecheck and test commands at scaffold.

## Rules

- Write or update a failing test before changing behaviour.
- Change only files allowed by the current ticket.
- docs/evidence/session-log.md and docs/evidence/screenshots/ may always be updated, in addition to a ticket's allowed files, for evidence only.
- Record an ADR before adding any new dependency.
- Keep secrets out of the app, bundled configuration, logs and repository.
- Always record provenance and credits for content and display them with that content.
- Make the smallest change that works.
- Use one ticket, one branch and one PR. Run Codex /review before merge.
