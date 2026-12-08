# Encore Sing-Along | Plan

This four-week plan implements the [Understand stage](01-understand.md) with the six decisions in [the ADR directory](adr/). Budgets are proposed acceptance targets. Device availability, field performance and provider entitlements remain unverified.

## Architecture

```mermaid
flowchart LR
  UI[Expo Router screens] --> P[Pack selection and download queue]
  P --> E[LRCLIB / MusicBrainz / Cover Art Archive / Wikipedia]
  P --> DB[(Private SQLite + FTS5)]
  P --> Art[Private thumbnail cache]
  UI --> R[Search / timed lyrics / artist / credits]
  R --> DB
  R --> Art
  UI --> M[Foreground microphone capture]
  M --> X[HTTPS serverless recognition proxy]
  X --> A[ACRCloud]
  UI --> C[Ephemeral chat]
  C --> N[Nearby native adapter]
  N <-->|Verified local text connection| Peer[Second Android phone]
```

Only pack preparation and identification need internet. Setlists can be user-entered or selected from a local list with recorded origin. Resolve album editions and paginate artist release groups before fetching tracks. Preview the selected scope, estimated bytes and matched track count. An artist selection can contain a subset of releases. Full discography traverses them all and reuses duplicate recording data.

Use separate provider queues. Pace MusicBrainz at one request per second, identify the client and respect current provider headers. Serialize LRCLIB calls, honour Retry-After, and back off on CAA 503 and Wikimedia throttling. Use capped exponential backoff with jitter for transient failures, persist retry time and offer retry after five attempts. Mark permanent misses by track. Show completed/total, actual bytes, revised estimate and cancel. Reserve space before committing batches. Switch the active revision only after its content, availability statuses, index and credits are complete. Clean abandoned staging data and unreferenced artwork. [Service limits and licence sources](01-understand.md#4-external-services-and-local-storage)

Private packs stay on the handset. Disable pack backup, device transfer, export and peer payloads other than bounded chat text. Render inline provider/creator credits for each sourced item, including preview, snippet, identification and offline views. Link to full per-pack terms, revision, attribution and modifications. Skip content without a permitted use. The proxy accepts only bounded recognition input, enforces size/time/quota limits, signs upstream calls with a managed secret and returns minimal candidate data. Disable request-body logging. Delete temporary audio on success, rejection or timeout.

## Technology and source checks

| Choice | Planned pin and reason |
| --- | --- |
| Runtime and navigation | Expo SDK 58, RN 0.88, React 19 and Expo Router 58 provide version-aligned native navigation. Use Hermes and an Expo development build with native modules, then measure a release build. Use Node 22 (at least 22.13). [SDK matrix](https://docs.expo.dev/versions/v58.0.0/) · [Router](https://docs.expo.dev/versions/latest/sdk/router/) |
| Local state and lists | React 19 hooks, reducers and Context for selection, clock and chat state. SQLite is the persistent authority. Use RN 0.88 FlatList with stable line IDs and a bounded render window. It provides virtualisation without a second list library. |
| Storage and media | SDK-aligned expo-sqlite 58 with FTS5, expo-image 58 for lazy thumbnails and expo-audio 58 for bounded capture. Store the encoded sample in private temporary storage only for the duration of the call. [SQLite options](https://docs.expo.dev/versions/latest/sdk/sqlite/) |
| Android peer transport | A maintained candidate exists, expo-nearby-connections 1.x. Its compatibility table documents Expo 55/RN 0.83 for 1.1.0. SDK 58 compatibility is unverified. Plan a local Expo Kotlin module exposing advertise/discover, connection code, accept/reject, send text and stop over Google's point-to-point strategy. Google implements discovery, transport and encryption. [Wrapper](https://github.com/puguhsudarma/expo-nearby-connections) · [Published releases](https://www.npmjs.com/package/expo-nearby-connections) · [Nearby setup](https://developers.google.com/nearby/connections/android/get-started) |
| Device floor | Expo 58 supports Android 7+. Inspected the manifest inside Google's 19.5.1 Nearby AAR and found API 24. Choose API 24, the lowest common floor. Validate transitive dependencies, FTS5 and permissions in the first merged build. Use the OS-specific matrix in Understand and request permissions on feature entry. [Google SDK listing](https://developers.google.com/android/guides/setup) · [Published AAR](https://dl.google.com/dl/android/maven2/com/google/android/gms/play-services-nearby/19.5.1/play-services-nearby-19.5.1.aar) |
| Tests and checks | Jest 30, jest-expo 58 and React Native Testing Library 14 for deterministic logic and screen interaction tests. TypeScript 6 strict mode with no-emit checking. Proposed ESLint 9 with the SDK-compatible Expo config. Lock patches and validate peers at scaffold. [Expo test guidance](https://docs.expo.dev/develop/unit-testing/) · [SDK 58 template](https://raw.githubusercontent.com/expo/expo/sdk-58/templates/expo-template-default/package.json) |
| Recognition proxy | Proposed AWS Lambda on Node 22 with HTTPS gateway throttling, managed secrets and a fixed daily upstream request ceiling. Confirm service availability, ACRCloud tier and budget before deployment. Mock upstream requests in CI. [ACRCloud terms](https://www.acrcloud.com/terms/) |

## Local schema and module map

The following describes migrations to write at scaffold. Each id is a primary key. Enable foreign keys on every connection. Store milliseconds as integers, text as UTF-8 and byte counts as integers.

| Table | Keys, fields and invariants |
| --- | --- |
| packs / pack_revisions | packs(id, title, scope, source_selection, active_revision_id). Revisions(id, pack_id FK, state, created_at, byte_count). Active revision must belong to that pack. Atomically publish a complete revision. |
| artists / releases | artists(id, mbid, name, bio). releases(id, mbid, title, date, art_path). Unique non-null MBIDs. release_artists(release_id, artist_id, position) preserves collaborations. |
| tracks / release_tracks | tracks(id, recording_mbid, title, duration_ms, version_key). track_artists(track_id, artist_id, position). release_tracks(release_id, disc, position, track_id) keeps editions and repeated recordings distinct. |
| pack_tracks | (revision_id, position) primary key, track_id FK, lyric_version_id nullable FK, availability. A track may recur in a setlist. Index (revision_id, track_id). |
| lyric_versions / timed_lines | lyric_versions(id, track_id, source_version, format). timed_lines(id, lyric_version_id, ordinal, start_ms nullable, text), unique (lyric_version_id, ordinal). Null timing supports plain lyrics. Keep content snapshots immutable while referenced. |
| credits / provenance | credits(id, creator, attribution_text, licence_name, licence_url, changes). provenance(id, provider, external_id, source_url, source_revision, retrieved_at, rights_status, evidence_ref, credit_id FK). Link through typed FK junctions for pack revision, artist bio, release metadata, artwork, track metadata and lyric version. Pin credited asset versions per revision so a refresh cannot alter a ready pack. |
| jobs | (id, revision_id, provider, resource_key, state, attempts, next_retry_at, bytes), unique (revision_id, provider, resource_key). Persist cancellation and reclaim interrupted work idempotently. |
| FTS5 | line_fts(text), rowid = timed_lines.id, Unicode tokenizer. Index title and credited artist names once per track in track_fts(title, artists), rowid = tracks.id. Maintain indexes in the same transaction as inserts/deletes. Bind escaped phrase queries, join hits to the active pack and lyric version, limit results and return line IDs for tap-to-resync. Rebuild and check row parity on migration. |

Routes live in `app/`. Under `src/`, `packs` resolves selections, `downloads` schedules work, `sources` adapts providers, `credits` renders attribution, and `db` owns migrations and queries. `artists`, `search`, `lyrics`, `recognition` and `chat` own their feature logic. Native calls live in `modules/nearby/`, cloud signing in `proxy/`, shared fixtures and device protocols in `tests/`, measurements in `docs/evidence/`, automation in `.github/workflows/`. These paths are planned.

## Performance

Reference configurations for acquisition: low-end Galaxy A03 Core (2 GB, Android 11 Go), mid-range Pixel 6a (6 GB, Android 13 test image), high-end Pixel 8 Pro (12 GB, Android 14 test image). Record actual SKU, OS, battery health and Play services. Use an API 24 emulator separately for minimum-floor installation. Physical phones are required for radio and battery evidence.

| Budget | Protocol and proposed pass threshold |
| --- | --- |
| Cold start | On low-end hardware force-stop an installed release build without clearing the ready pack. Measure launch to interactive pack list using Perfetto startup traces and an app-ready marker. Across 20 starts, p95 ≤ 2.5 s. |
| Search | Seed 5,000 synthetic songs with 50 lines each. Run 100 mixed title, artist and phrase queries offline on the low-end phone, including common phrases and misses. Measure submit to painted first page, p95 ≤ 200 ms. Report cold first query separately. |
| Lyric scrolling | On low-end hardware at 60 Hz, trace a three-minute timed song, fast fling and tap-to-resync using Perfetto FrameTimeline or gfxinfo. Target ≤ 5% frames over 16.7 ms and zero stalls over 100 ms. Use a virtual list and update only changed lines. |
| APK | Weigh the main CI installable arm64 release APK in bytes before upload. Target ≤ 45 MiB, excluding all user packs. Compare the same ABI/build type each week. |
| Album storage | For a fixed 12-track, 600-line fixture, checkpoint SQLite and measure growth of DB, index and private files from a fresh install. Target ≤ 2 MiB with one low-resolution thumbnail and ≤ 1 MiB in lite mode. Batch writes in transactions, lazy-load thumbnails, skip all artwork in lite mode. |
| Battery | Two-hour unplugged low-end run at fixed brightness (50%), 60 Hz and matched starting charge. Cycle lyrics continuously, search every ten minutes and chat for ten minutes with internet off and local radios on. Target ≤ 20 percentage points lost. Repeat three times, report median and worst, capture batterystats and compare with an identical reading-only run. |

## Tests and release evidence

Write a failing unit or screen test first. Unit-test timestamp selection with a fake monotonic clock, rate-limit scheduling with fake time, cancellation, missing rights, FTS phrase escaping and proxy validation. Integration tests use fixture HTTP responses, transactions against real SQLite/FTS5 and app restart boundaries. Jest mocks alone cannot establish native behaviour. Run these manual scripts against an identified APK and record raw outcomes.

| Understand metric | Integration and physical-device script |
| --- | --- |
| Offline readiness | Interrupt refresh before publication, restart, then finish a fresh download. Cold-start ten times in airplane mode. Require 10/10 opening the setlist, lyrics, artist and credits. Audit provenance for every asset. |
| Find a chorus | Integration-test title, artist and phrase hits including duplicate editions. Give five first-time users queries balanced across all three forms. At least four find their line unaided within 15 seconds. |
| Lyric timing | Start the reference recording and tap Start together. Compare screen capture against 20 reference timestamps. At least 18 within ±0.5 s. Repeat a verse and tap to re-anchor. |
| Recognition | Mock success, denial, quota, timeout and no match. On a phone run ten noisy playback samples with known ground truth. Require ≥ 8 correct. Separately report correct/10 authorised live excerpts as stretch. |
| Offline chat | Two physical phones, five metres apart, mobile data off and Wi-Fi/Bluetooth on without internet. Confirm matching codes, send both ways, leave. Require ≥ 9/10 sessions within 30 s. Repeat in a crowd and report separately. Test denial and radio loss. |

## Delivery and backlog

For each issue create one `codex/<issue>-<slug>` branch and one draft PR. Put the failing test, passing result, allowed paths and issue link in the PR. Run Codex /review, address findings and require green checks before merging. Add a dependency ADR before adoption and include its exact path in the ticket scope. Week 4 Later tickets are stretch evaluations after MVP acceptance.

GitHub Actions on every pull request will install from the lockfile and run lint, strict typecheck and Jest tests with fixture services. On main, repeat the checks, prebuild Android from the pinned config, assemble a standalone arm64 release APK with embedded JS and a CI-only test signing key, then upload the APK, checksum and commit SHA as a workflow artifact. Never embed provider secrets or expose signing material to fork PRs. Smoke-install the artifact in the release check. This stage adds the plan only.

| Milestone | Exit condition |
| --- | --- |
| week-1 | Installable baseline, CI, native feasibility and searchable fixture |
| week-2 | A user can prepare and inspect a credited offline pack |
| week-3 | Offline search and manual sync work, recorded playback can be identified |
| week-4 | Two-phone chat, physical-device evidence and measured release budgets |

| Week | Scope | Ticket | Acceptance criteria | Allowed files |
| --- | --- | --- | --- | --- |
| 1 | mvp | [#1 Scaffold the Android development build](https://github.com/Shashank10-dev/encore-singalong/issues/1) | An SDK 58 Hermes development build opens on API 24. Record the merged minSdk, lockfile, tool versions and working commands in AGENTS.md. | `package*.json`, `app.json`, `tsconfig.json`, `eslint.config.js`, `jest.config.js`, `.gitignore`, `app/_layout.tsx`, `app/index.tsx`, `AGENTS.md`, `tests/smoke/**`, `docs/adr/0007-scaffold-dependencies.md` |
| 1 | mvp | [#2 Prove Nearby pairing on two phones](https://github.com/Shashank10-dev/encore-singalong/issues/2) | Record actual OS and Play services versions. Both users verify matching codes, send one text and disconnect offline. Document API 24 install and any missing hardware coverage. | `modules/nearby/**`, `app.config.*`, `app.json`, `tests/device/nearby/**`, `docs/evidence/nearby.md`, `docs/adr/0008-nearby-dependency.md` |
| 1 | mvp | [#3 Establish PR checks and main APK](https://github.com/Shashank10-dev/encore-singalong/issues/3) | A failing check prevents the APK job. A successful main run publishes a downloadable installable APK identified by commit SHA. | `.github/workflows/**`, `tests/smoke/**` |
| 1 | mvp | [#4 Create pack schema and search fixture](https://github.com/Shashank10-dev/encore-singalong/issues/4) | Migrations run twice safely across restart. A synthetic 5,000-song fixture supports pack-scoped phrase hits. Failed staging preserves active data. | `src/db/**`, `tests/db/**`, `tests/fixtures/**` |
| 2 | mvp | [#5 Resolve user-selected pack contents](https://github.com/Shashank10-dev/encore-singalong/issues/5) | Setlist, album, artist selection and full discography each preview ordered recordings. Handle paginated releases, repeated tracks, missing matches and edition ambiguity. | `src/packs/**`, `src/sources/**`, `app/packs/**`, `tests/packs/**` |
| 2 | mvp | [#6 Fetch content with source credits](https://github.com/Shashank10-dev/encore-singalong/issues/6) | LRCLIB, MusicBrainz, CAA and Wikipedia adapters return content with source IDs, rights status and offline credits. Unknown rights and absent art have tested fallbacks. | `src/sources/**`, `src/credits/**`, `tests/sources/**` |
| 2 | mvp | [#7 Queue and cancel pack downloads](https://github.com/Shashank10-dev/encore-singalong/issues/7) | Per-source throttling survives retries. Show track count, bytes, estimate and cancel. Cancelling a discography or losing power leaves the old pack readable. Ready packs reopen offline. | `src/downloads/**`, `src/db/**`, `app/packs/**`, `tests/downloads/**` |
| 2 | mvp | [#8 Show offline artist and pack credits](https://github.com/Shashank10-dev/encore-singalong/issues/8) | Artist bio, release list and pack Credits open in airplane mode. Credit every sourced screen, including previews and search snippets. Lite mode suppresses all artwork reads and requests. | `app/**`, `src/credits/**`, `src/artists/**`, `src/packs/**`, `tests/screens/**` |
| 3 | mvp | [#9 Find tracks and lyric fragments offline](https://github.com/Shashank10-dev/encore-singalong/issues/9) | Title, artist and phrase queries on the active pack return matching tracks and line anchors. Empty results identify scope. Meet the search budget. | `app/search/**`, `src/search/**`, `src/db/**`, `tests/search/**` |
| 3 | mvp | [#10 Follow and resync a lyric line](https://github.com/Shashank10-dev/encore-singalong/issues/10) | Manual start advances by timestamp. Tapping a repeated verse re-anchors immediately. Support plain text and test the timing and scrolling budgets. | `app/lyrics/**`, `src/lyrics/**`, `tests/lyrics/**` |
| 3 | mvp | [#11 Sign recognition calls in a serverless proxy](https://github.com/Shashank10-dev/encore-singalong/issues/11) | Mocked valid samples produce a candidate. Oversize, invalid, rate-limited and timed-out requests have bounded responses. Credentials and raw samples stay out of logs. | `proxy/**`, `tests/proxy/**` |
| 3 | mvp | [#12 Identify recorded playback on demand](https://github.com/Shashank10-dev/encore-singalong/issues/12) | Ask for mic permission on tap, bound capture, discard temporary audio, credit the provider and offer offline search on every failure. Run ten noisy playback trials. | `app/identify/**`, `src/recognition/**`, `tests/recognition/**`, `docs/evidence/recognition.md` |
| 4 | mvp | [#13 Ship one-to-one offline chat](https://github.com/Shashank10-dev/encore-singalong/issues/13) | Permission denial preserves pack access. Require matching-code confirmation on both phones, reject a third peer and clear messages on leave. Run the five-metre protocol. | `app/chat/**`, `src/chat/**`, `modules/nearby/**`, `tests/chat/**`, `docs/evidence/chat.md` |
| 4 | mvp | [#14 Measure offline usability and release budgets](https://github.com/Shashank10-dev/encore-singalong/issues/14) | Run the metric scripts and performance matrix. Publish raw results, device/OS, missed thresholds and missing coverage. Verify the main APK installs. | `tests/device/**`, `docs/evidence/**` |
| 4 | later | [#15 Evaluate live recognition separately](https://github.com/Shashank10-dev/encore-singalong/issues/15) | Report correct candidates out of ten authorised live excerpts separately from playback and record arrangement/noise conditions. | `tests/device/recognition/**`, `docs/evidence/recognition.md` |
| 4 | later | [#16 Evaluate automatic lyric alignment](https://github.com/Shashank10-dev/encore-singalong/issues/16) | Compare an existing alignment tool against manual anchors on authorised audio. Record timing error and a go/no-go decision. | `docs/research/auto-sync.md` |
| 4 | later | [#17 Evaluate multi-fan rooms](https://github.com/Shashank10-dev/encore-singalong/issues/17) | Document a three-device test covering consent, blocking, disconnects and an existing Nearby strategy before expanding chat. | `docs/research/group-chat.md` |
| 4 | later | [#18 Evaluate online catalogue discovery](https://github.com/Shashank10-dev/encore-singalong/issues/18) | Specify how catalogue results and downloaded tracks are distinguished, with rights-gated availability and an offline empty state. | `docs/research/catalogue.md` |
