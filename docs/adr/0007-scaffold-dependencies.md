# Scaffold dependencies

## Context

Issue #1 needs a reproducible Android development build and checks for its initial route.

## Decision

Use the Expo 58 package set with React 19.3 and React Native 0.88. Expo Router and its compatible navigation peers provide the route. Expo Dev Client runs the custom development build. Expo Build Properties configures the Android API 24 floor.

Use ESLint 9 with the Expo flat config, TypeScript 6 in strict mode, and Jest 30 with jest-expo and React Native Testing Library 14 for a landing-screen smoke test.

## Consequences

Commit the npm lockfile. Generate native projects locally from Expo configuration. Check the native minimum SDK and Hermes on an Android API 24 target.
