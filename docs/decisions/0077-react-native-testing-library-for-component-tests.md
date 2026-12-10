# DR-0077: React Native Testing Library for Component Tests

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Component tests run in Jest (DR-0007). Each test checks that a component shows the right content for a given state, and sends the right event when it is used. Which library renders and queries the components in the tests?

## Considered Options

- React Native Testing Library
- React Testing Library

## Decision Outcome

Chosen option: "React Native Testing Library", because it renders React Native components and queries them the way a user finds them, by text and role.

### Consequences

- Good, because components only display state, so component tests need no client state actors.
- Good, because a shared component's code is the same on every platform, so each shared component is tested once.

## Pros and Cons of the Options

### React Native Testing Library

- Good, because Expo documents React Native Testing Library for testing React Native components.

### React Testing Library

- Bad, because it renders to the browser DOM, and the components are React Native components.

## Assumptions

None.

## Sources

### [Unit testing with Jest - Expo Documentation](https://docs.expo.dev/develop/unit-testing/)

Retrieved 2026-11-27.

- Expo documents React Native Testing Library for rendering and querying components.

  > a lightweight solution for testing React Native components.

### [Queries - React Native Testing Library](https://oss.callstack.com/react-native-testing-library/docs/api/queries)

Retrieved 2026-11-27.

- React Native Testing Library queries components by role and by text.

  > Returns a `TestInstance` with matching `role` or `accessibilityRole` prop.
  >
  > Returns a `TestInstance` with matching text – may be a string or regular expression.

### [React Testing Library | Testing Library](https://testing-library.com/docs/react-testing-library/intro/)

Retrieved 2026-11-27.

- React Testing Library renders to the browser DOM.

  > React Testing Library builds on top of DOM Testing Library by adding APIs for working with React components.
  >
  > So rather than dealing with instances of rendered React components, your tests will work with actual DOM nodes.
