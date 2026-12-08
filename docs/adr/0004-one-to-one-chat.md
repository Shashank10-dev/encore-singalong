# Chat scope

## Context

Two nearby fans can exchange a question without internet or a shared identity.

## Decision

Use Google Nearby Connections point-to-point with ephemeral aliases, explicit mutual authentication and text-only payloads. Group rooms are Later.

## Consequences

Stop discovery after pairing. Clear chat on leave, reject additional peers and never send content files. Test physical phones with radios on and internet unavailable.
