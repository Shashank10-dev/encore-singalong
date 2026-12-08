# Offline performance and lite mode

## Context

A large discography must stay usable on a 2–3 GB phone during a two-hour show.

## Decision

Adopt the budgets, device tiers and measurement protocols in the plan. Use Hermes, virtualised lists, lazy thumbnails, batched SQLite writes and an artwork-free lite mode.

## Consequences

Measure release-equivalent builds on physical hardware. Record regressions per device. Defer larger images and cap query results before trading away offline access.
