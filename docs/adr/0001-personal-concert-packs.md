# Pack ownership and content rights

## Context

Fans need different sets, albums and catalogue depth before entering a venue.

## Decision

Let users choose a setlist, album, artist selection or full discography. Fetch lyrics from LRCLIB, core metadata from MusicBrainz, optional art from Cover Art Archive and bio text from Wikipedia. Downloads require user action and stay in app-private storage. Exclude packs from OS backup/device transfer. Show persistent source credits wherever content appears and a detailed Credits page per pack.

## Consequences

Personal use and attribution do not grant rights. LRCLIB does not license the lyrics. Track rights for words, timing, artwork and text separately. Where permitted use cannot be established, show metadata and unavailable status. No pack export, server copy or peer transfer. Queue by provider with retries, backoff, progress, size estimate and cancellation. An interrupted refresh preserves the previous pack.
