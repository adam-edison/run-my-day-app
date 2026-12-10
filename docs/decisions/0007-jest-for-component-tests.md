# DR-0007: Jest for Component Tests

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

Components only display state. The components are React Native components, which Expo renders on Android, iOS, and web, and Expo documents only Jest with jest-expo for testing them. Which test runner runs the component tests?

## Considered Options

- Jest with the jest-expo preset
- Vitest with vitest-native

## Decision Outcome

Chosen option: "Jest with the jest-expo preset", because Expo officially supports jest-expo, which mocks the native part of the Expo SDK and handles most of the setup.

### Consequences

- Bad, because the core and server tests use Vitest (DR-0006), so two test runners are maintained.
- Bad, because code for one platform is not covered by component tests. Maestro covers it on Android and iOS, and Playwright covers it on the web.

## Pros and Cons of the Options

### Jest with the jest-expo preset

- Good, because Expo documents React Native Testing Library together with Jest.

### Vitest with vitest-native

- Bad, because Expo documents only Jest with jest-expo.
- Bad, because Vitest support for Expo comes only from a community plugin that has not reached version 1.0.
- Bad, because Vitest has no official support for React Native components, and a Vitest maintainer points to a community package for it.

## Assumptions

None.

## Sources

### [Unit testing with Jest - Expo Documentation](https://docs.expo.dev/develop/unit-testing/)

Retrieved 2026-11-27.

- Expo documents only Jest with jest-expo for testing components. The page does not mention Vitest.

  > Jest is the most widely used unit and snapshot JavaScript testing framework.

- jest-expo mocks the native part of the Expo SDK and handles most of the setup.

  > which is a Jest preset that mocks the native part of the Expo SDK …
  >
  > handles most of the configuration required for your Expo project.

- Expo documents React Native Testing Library for rendering and querying components.

  > a lightweight solution for testing React Native components.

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
