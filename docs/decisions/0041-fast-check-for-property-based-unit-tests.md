# DR-0041: fast-check for Property-Based Unit Tests

**Status:** Accepted  
**Date:** 2026-11-28

## Context

Vitest runs the unit tests for the core package and the server.

Property-based testing runs one test against many generated inputs. fast-check is a property-based testing library for JavaScript and TypeScript.

fast-check needs no special test runner integration. It works with Vitest.

Example: a recurrence rule repeats a task every second Tuesday. A property test generates hundreds of start dates and checks that each next date falls on a Tuesday 14 days later.

## Decision

- The unit tests use fast-check.
- fast-check is used only in fast unit tests that run in Vitest.
- Property tests are added next to example tests. They do not replace them.
- Repeat rules and per-field conflict resolution get property tests.
- Any other fast unit test that needs more verification can add property tests.

Example: a repeat rule gets a property test in Vitest next to its example tests. fast-check generates many start dates for the rule.

## Alternatives Considered

No property-based testing, rejected:

- Edge cases would depend on hand-picked examples.
- Even experienced developers miss edge cases in hand-picked examples.

## Rationale

- fast-check runs in Vitest with no extra setup.
- Logic with many input cases, such as repeat rules and per-field conflict resolution, suits property tests.

## Consequences

- fast-check adds another library and test style to learn.

## Assumptions

- Repeat rules and per-field conflict resolution benefit from property tests. Not found in official sources as of 2026-11-28.

## Sources

### [fast-check](https://fast-check.dev/)

Retrieved 2026-11-27.

- fast-check is a property-based testing library for JavaScript and TypeScript.

  > Property-based testing for JavaScript and TypeScript

- It needs no special test runner integration.

  > fast-check can be used within any test runner without any specific integration needed.

- It works with Vitest.

  > It works well with Jest, Mocha, Vitest, and others.

### [Why Property-Based? | fast-check](https://fast-check.dev/docs/introduction/why-property-based/)

Retrieved 2026-11-28.

- Even experienced developers miss edge cases in example-based tests.

  > even seasoned developers can miss edge cases.
