# Android device floor and native integration

## Context

Low-memory devices matter. Android support depends on the Expo runtime, Google Play services and the chosen native integration.

## Decision

Target minSdk 24. Expo SDK 58 starts at Android 7 and the published play-services-nearby 19.5.1 AAR declares minSdkVersion 24. Use a development build and a thin local Expo module for Nearby on SDK 58. See the compatibility evidence in the plan.

## Consequences

Verify the merged manifest and API 24 launch at scaffold. Require compatible Google Play services for chat. Keep pack reading available if Nearby is unavailable. Validate permissions across API 24, 31 and 33+.
