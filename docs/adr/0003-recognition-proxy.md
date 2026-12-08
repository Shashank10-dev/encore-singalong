# Recognition scope and credentials

## Context

Fan recordings include crowd noise. Live arrangements may differ from the reference recording.

## Decision

Use ACRCloud's free tier if available or its lowest suitable tier. Test recorded playback for MVP. Report live renditions separately as stretch. A small serverless proxy signs bounded requests with server-held secrets.

## Consequences

Recognition requires connectivity and consent. Limit traffic and cost, discard audio after the request and fall back to local search. Confirm quotas and price in the project console before activating billing.
