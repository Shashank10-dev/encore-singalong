# Encore Sing-Along | Understand

Solo Android-first project for the GfG × OpenAI Build with Codex challenge. The stories and targets below are proposed scope. Personas are assumptions pending interviews. The service review distinguishes provider documentation from decisions that still need evidence.

## 1. Problem and why it matters

A fan may hear a chorus they want to join but know neither the title nor the next line. Looking it up takes them away from the performance, and an unreliable venue connection can make the answer arrive after the chorus ends. A concert pack prepared before the show gives the fan a short path from a few remembered words to the right line while offline. It also gives them the setlist and artist context when a live performance differs from the recording.

## 2. Target users

| Persona (ASSUMPTION) | Moment of need | What would help |
| --- | --- | --- |
| First-time listener | Recognises a phrase in the opener's chorus, but cannot name the song | Search downloaded lyrics by words and jump to the matching line |
| Returning fan | Knows the catalogue but loses their place when the singer repeats a verse | Open the setlist in show order and tap the line where the band resumes |
| Solo attendee | Wants to ask a nearby fan about the encore without sharing a phone number | Join a short-lived, opt-in chat using a session alias |

## 3. User stories and acceptance criteria

| Stage | As a fan, I want to… | Acceptance criteria |
| --- | --- | --- |
| MVP | Prepare a pack before leaving home | Show the curated setlist, artist and available timed lyrics before download. Mark ready only after required content and credits are saved. After an interrupted update the previous complete pack still opens. |
| MVP | Find a song from the title, artist or a phrase | With networking disabled, each of the three queries returns the expected packed track. A phrase result shows the matching line. An empty result explains the search covers downloaded songs. |
| MVP | Follow the chorus as it happens | Starting at a selected line advances the highlight at the stored line timestamps. Tapping another line resets the timing from there. Missing timestamps yield a labelled plain-text view if cleared text exists. |
| MVP | Learn who is on stage | After a cold start offline, open the packed artist profile, credited bio and release list. A missing cover leaves the title and release date readable. |
| MVP | Identify an unfamiliar song by microphone | On request, explain cloud recognition and capture one bounded sample with permission. Show the returned candidate for confirmation. On denial, timeout, no match or offline status, offer pack search and stop capture. |
| MVP | Ask another nearby fan what just played | Two consenting Android devices with mobile data off and no internet access can discover each other, verify the connection, exchange text under session aliases and leave. Leaving stops discovery and ends the session. |
| Later | Discover songs outside my pack | Online title or artist searches distinguish catalogue results from downloads and offer cleared lyrics when available. Offline searches identify the pack being searched. |
| Later | Talk with several nearby fans | Three consenting devices can join a room. A blocked sender's new messages stay hidden, and a disconnected participant is shown as offline. |

## 4. External services and local storage

Verified facts are scoped to the linked documentation. The final column records proposed behaviour and unresolved assumptions. Use existing SDKs, APIs and SQLite search throughout.

| Dependency and need | Verified behaviour and limits | Licence or attribution | Offline design and assumptions |
| --- | --- | --- | --- |
| LRCLIB — retrieve timestamped lyrics by track metadata | Anonymous API access is supported. Identify the client. Limits vary by client and have no fixed contractual value. On HTTP 429 respect Retry-After. [API documentation](https://lrclib.net/docs.txt) | ASSUMPTION pending track-level evidence — display, indexing and offline redistribution rights need clearance for both the words and timed file. | Download only cleared records. Index phrases locally. Record the edition and duration to avoid pairing studio timing with a different version. |
| ACRCloud — identify a brief microphone sample | Cloud recognition returns candidate metadata. Standard fingerprinting targets the same recorded version. Quotas and rate limits depend on the console or order. [Recognition modes](https://docs.acrcloud.com/tutorials/recognize-music) · [Identification API](https://docs.acrcloud.com/reference/identification-api) | Customer use is governed by the service agreement and plan. ASSUMPTION — project quota, metadata retention and any display credits await account review. [Terms](https://www.acrcloud.com/terms/) | Cloud lookup needs connectivity. Offline, go straight to setlist or phrase search. Keep cloud signing secrets off the handset. |
| MusicBrainz — match artist IDs and collect release groups for a discography | Identify the app with a descriptive User-Agent and pace public API calls at no more than one per second per client application. Review commercial access terms if use changes. [Web service](https://musicbrainz.org/doc/MusicBrainz_API) | Core data is CC0. Supplementary data has separate CC BY-NC-SA terms. Select core artist and release fields and retain source IDs. [Data licences](https://musicbrainz.org/doc/About/Data_License) | Fetch during pack preparation and store the selected records locally. ASSUMPTION — artist and release matches will be curated for the pilot. |
| Cover Art Archive — optional release thumbnails by MusicBrainz ID | The API documents redirects, missing art and HTTP 503 on rate limiting. ASSUMPTION — numeric ceiling unverified. Back off on 503. [API](https://musicbrainz.org/doc/Cover_Art_Archive/API) | Artwork has its own copyright. Confirm permission and credits for each image. [Archive](https://musicbrainz.org/doc/Cover_Art_Archive) | Bundle a thumbnail only when its licence permits offline copies. Otherwise use a text-only release entry. |
| Wikipedia via MediaWiki — short attributed artist biography | API limits vary by client identity and are measured per minute. Wikimedia recommends at most three concurrent requests. Use an identifying User-Agent and honour retry guidance. [Rate limits and client tiers](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits) | Check the article's reuse notices. For CC BY-SA text, retain attribution, licence link and change notice, and license adaptations on the applicable share-alike terms. [Wikimedia reuse terms](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use) | Save the excerpt, article title, revision link, author credit via page history, modification notice and licence with the pack. Omit separately licensed media. |
| Google Nearby Connections — local discovery and text delivery | Uses local radios for offline peer connections via Google Play services. Cloud request rates do not apply to peer messages. ASSUMPTION — usable crowd range and peer capacity need device tests. [Overview](https://developers.google.com/nearby/connections/overview) | Review Google APIs terms and bundled SDK notices for the chosen integration. ASSUMPTION — any additional wrapper notices depend on selection. [API terms](https://developers.google.com/terms) | Require compatible Play services and enabled radios. Verify peer authentication codes before accepting. Use temporary aliases and retain no chat history after leaving. |
| SQLite via expo-sqlite — persist packs and search lyric text with FTS5 | Local database operations have no provider request quota. FTS5 supports phrase queries. Expo exposes full-text-search build configuration. [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) · [FTS5](https://www.sqlite.org/fts5.html) | SQLite deliverables are public domain. Preserve separate package notices for the Expo wrapper and content credits for stored records. [SQLite copyright](https://www.sqlite.org/copyright.html) | Keep pack data, credits and index on device. ASSUMPTION — verify FTS5 in the chosen Android build with a known phrase after restart. |

**Setlist source (ASSUMPTION).** For the pilot, use a manually supplied, rights-cleared setlist from the participating artist. Record who supplied it and when. Label a predicted order as provisional.

## 5. Android platform needs

- **Microphone.** Declare RECORD_AUDIO and request it at runtime when the fan taps Identify. The proposed flow captures in the foreground and releases the microphone after one attempt. Declare INTERNET for pack fetching and cloud recognition. [Android audio capture](https://developer.android.com/media/platform/mediarecorder)
- **Nearby discovery.** Google's manifest specifies legacy Bluetooth permissions through API 30, Wi-Fi state permissions through 32, coarse location through 32 and fine location on 29–32. From 31 request Bluetooth scan, advertise and connect at runtime. From 33 request nearby Wi-Fi devices. Google's example marks scan and nearby Wi-Fi as never used to infer location. On Android 17, apps targeting API 37+ using WIFI_LAN also need local-network permission. Request applicable dangerous permissions on chat entry. If denied, keep pack browsing available. [Nearby Android setup and permission matrix](https://developers.google.com/nearby/connections/android/get-started)
- **Minimum SDK.** Expo documents Android 7+ (API 24) for its current SDK. ASSUMPTION — API 24 is a candidate floor. Choose the highest minimum required by the pinned Expo SDK, recognition SDK and maintained Nearby wrapper. Confirm a development build on that floor and on API 31 and 33+ physical phones before promising support. Native dependencies outside Expo Go need a development build. [Expo SDK support](https://docs.expo.dev/faq/) · [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)

## 6. Risks and mitigations

| Risk | Mitigation and test |
| --- | --- |
| Unclear lyrics or artwork rights | Maintain per-item provenance, permitted uses, credits and licence evidence. Exclude items lacking clearance. Start with an artist-authorised pack. |
| Crowd noise, live arrangements and tempo drift | Test recorded playback and actual authorised live performances separately. Confirm candidate identity, allow manual search and let the fan re-anchor the highlighted line. |
| Short or inconsistent radio range in crowds | Test two physical phones at several distances with people between them. Indicate disconnection and allow deliberate reconnection. Limit the first demo to one peer. |
| Battery drain | Stop scanning after pairing or leaving chat. Keep microphone capture user-triggered. Compare a fixed-duration offline reading session with and without chat on the same phone and brightness. |
| Permission friction | Explain the feature at the moment of use. Test first grant, denial and permanent denial on both sides of the Android 12 permission change. Offer Settings only when the user retries a blocked feature. |

## 7. MVP success metrics

Proposed pilot targets, not measured results. Record device, OS, pack version and test conditions alongside each result.

| Outcome | Measurement and proposed pass threshold |
| --- | --- |
| Ready means usable offline | 10/10 cold starts in airplane mode open the complete pack, timed lyrics, bio and credits. Every distributed item has documented rights. |
| Fans find the chorus in time | At least 4 of 5 first-time testers find a specified line unaided in 15 seconds. Cover title, artist and phrase queries across the trials. |
| Timing follows the chosen recording | At least 18 of 20 sampled highlights occur within half a second of their cleared reference timestamps after manual start. Test manual resync separately on a repeated verse. |
| Recognition earns its place | At least 8/10 correct candidates on noisy recorded playback. Report a separate hit rate on 10 authorised live excerpts and revisit scope if fewer than half match. |
| Chat works without venue internet | At least 9/10 two-phone sessions at five metres exchange text both ways within 30 seconds with Bluetooth and Wi-Fi enabled and internet unavailable. Repeat in a crowd and report results separately. |

## 8. Open questions

1. Which artist can supply the pilot setlist, lyrics and timing files, and grant permission for in-app display, search and offline copies?
2. Is manually starting and resyncing each song acceptable for the demo when the live arrangement changes?
3. Must identification work on live renditions for the challenge, and what ACRCloud budget or plan is available to test that?
4. Is one-to-one anonymous chat enough for the MVP, or must the demo include a group room?
5. Which Android phones, OS versions and concert-like setting can we use for the offline and crowd tests?
