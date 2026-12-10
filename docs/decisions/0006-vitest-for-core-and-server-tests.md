# DR-0006: Vitest for Core and Server Tests

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

Most logic is plain TypeScript: the client state actors in the core package, the schemas, and the server. Most tests cover this logic, and they run often, so fast feedback matters most. Which test runner runs the core and server tests?

## Considered Options

- Vitest
- Jest

## Decision Outcome

Chosen option: "Vitest", because Vitest runs TypeScript and ESM with no extra setup, and gives a faster run than Jest.

### Consequences

- Good, because Vitest also runs the server's boundary tests against the API and the database.
- Bad, because React Native component tests use Jest (DR-0007), so two test runners are maintained.
- Bad, because shared test helpers cannot be imported by both runners without care, because their mock APIs differ.

## Pros and Cons of the Options

### Vitest

- Good, because Vitest officially supports plain TypeScript code.

### Jest

- Good, because React Native and Expo document only Jest for testing.
- Bad, because Jest's ESM support is experimental.

## Assumptions

- Jest runs the tests for this project slower than Vitest. Not found in official sources as of 2026-11-28.

## Sources

### [ECMAScript Modules · Jest](https://jestjs.io/docs/ecmascript-modules)

Retrieved 2026-11-27.

- Jest's ESM support is experimental.

  > Jest ships with experimental support for ECMAScript Modules (ESM).
  >
  > The implementation may have bugs and lack features.

### [Comparisons with Other Test Runners | Guide | Vitest](https://vitest.dev/guide/comparisons)

Retrieved 2026-11-27.

- Vitest's own comparison page states that Vitest gives a faster run than Jest.

  > it gives you a faster run for your unit tests and a jump in DX thanks to the default watch mode …

### [Features | Guide | Vitest](https://vitest.dev/guide/features)

Retrieved 2026-11-27.

- TypeScript and ESM work in Vitest without extra setup.

  > Out-of-the-box TypeScript / JSX support
  >
  > ESM first, top level await

### [Migrating from Jest | Vitest](https://vitest.dev/guide/migration/jest)

Retrieved 2026-11-27.

- The mock APIs of Vitest and Jest differ.

  > Vitest doesn't have an equivalent to `jest` namespace, so you will need to import types directly from `vitest` …
  >
  > In Vitest, the factory argument has to return an object with each export explicitly defined.

### [Testing · React Native](https://reactnative.dev/docs/testing-overview)

Retrieved 2026-11-27.

- React Native ships Jest and does not mention Vitest.

  > The default template of React Native ships with Jest testing framework.
