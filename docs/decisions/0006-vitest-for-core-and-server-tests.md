# DR-0006: Vitest for Core and Server Tests

**Status:** Accepted  
**Date:** 2026-11-27

## Context

Most logic is plain TypeScript: the client state actors in the core package, the schemas, and the server. Most tests cover this logic. The related unit tests run before each commit, and every test runs on each pull request. React Native and Expo document only Jest for testing.

## Decision

Vitest runs the unit tests for the core package and the server. It also runs the server's boundary tests against the API and the database. React Native component tests use Jest.

Example: a unit test for the Day actor in the core package runs in Vitest. A test for a React Native component that shows a task runs in Jest.

## Alternatives Considered

Jest everywhere, rejected:

- Jest's ESM support is experimental.
- Vitest's own comparison page states that Vitest gives a faster run than Jest.

Vitest everywhere, with vitest-native, rejected:

- Expo documents only Jest with jest-expo.
- Vitest support for Expo comes only from a community plugin that has not reached version 1.0.
- Vitest has no official support for React Native components. A Vitest maintainer points to a community package for React Native support.

## Rationale

- Tests run before each commit and on each pull request, so fast feedback matters most here.
- TypeScript and ESM both work without extra setup.
- Vitest officially supports plain TypeScript code.

## Consequences

- Two test runners are maintained: Vitest and Jest.
- Shared test helpers can't be imported by both runners without care, because their mock APIs differ.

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

### [Unit testing with Jest - Expo Documentation](https://docs.expo.dev/develop/unit-testing/)

Retrieved 2026-11-27.

- Expo documents only Jest with jest-expo. The page does not mention Vitest.

  > Jest is the most widely used unit and snapshot JavaScript testing framework.
  >
  > which is a Jest preset that mocks the native part of the Expo SDK …

### [Testing · React Native](https://reactnative.dev/docs/testing-overview)

Retrieved 2026-11-27.

- React Native ships Jest and does not mention Vitest.

  > The default template of React Native ships with Jest testing framework.

### [vitest-native — Test React Native as it ships](https://vitest-native.danfry.dev/)

Retrieved 2026-11-27.

- Vitest support for Expo comes only from a community plugin that has not reached version 1.0.

  > It's pre-1.0. Some options may still change before 1.0.
  >
  > Maintained successor to …

### [React native · vitest-dev/vitest · Discussion #1848](https://github.com/vitest-dev/vitest/discussions/1848)

Retrieved 2026-11-28.

- A Vitest maintainer states that React Native is not supported by Vitest itself.

  > It's not supported …

- A Vitest maintainer points to a community package for React Native support.

  > React Native is supported via vitest-react-native package.
