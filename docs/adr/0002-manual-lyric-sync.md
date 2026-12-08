# Manual lyric timing

## Context

Studio timestamps can drift when a performer changes tempo or repeats a verse.

## Decision

For MVP, the fan starts the clock at a line and taps any line to resynchronise. Automatic sync is Later.

## Consequences

Store ordered timestamps and a monotonic clock anchor. Offer plain text when timings are absent. Measure highlight error against the selected recording.
