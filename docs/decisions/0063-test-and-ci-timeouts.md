# DR-0063: Test and CI Timeouts

**Status:** Accepted  
**Date:** 2026-11-30

## Context

The fast development and testing principle states that development and testing are both fast. Related Vitest and Jest tests run before each commit, and all of them except the unchanged boundary tests run on each pull request (DR-0006, DR-0007, DR-0045). Slow device tests and every boundary test run nightly (DR-0030). lint-staged runs the pre-commit checks only on staged files (DR-0045).

Tool facts:

- Vitest's default test timeout is 5,000 ms.
- Vitest reports a test as slow after 300 ms by default. The slow test report does not fail the run.
- Vitest has no option that fails a run because a test is slow.
- Jest's default test timeout is 5,000 ms. Jest reports a test as slow after 5 seconds.
- GitHub Actions cancels a job that runs longer than its job timeout. The default job timeout is 360 minutes.

Example: a unit test for the routine state machine waits on a real 3-second timer. Each run of the test suite becomes 3 seconds slower, and no check fails.

## Decision

- Unit tests in Vitest have a timeout of 1,000 ms.
- Component tests in Jest have a timeout of 1,000 ms on the developer's computer and 5,000 ms in CI.
- A Vitest unit test that times out is retried once. A test that fails for any other reason is not retried.
- The server's boundary tests against PostgreSQL keep the 5,000 ms default.
- Each job in the pull request workflow has a timeout of 10 minutes.
- In CI, Vitest and Jest run one test file at a time.
- A test or job that goes over its limit fails, and the cause is fixed.
- The limits may be tuned at implementation.

Example: the routine state machine test with the 3-second timer fails at 1,000 ms. The test is changed to use fake timers and runs in a few milliseconds.

Example: a game runs on the developer's computer during a test run. The first ESLint check in a test file loads ESLint's parser and takes 3 seconds. The test times out, and the retry passes in a few milliseconds. The test with the 3-second timer still fails on both tries.

## Alternatives Considered

Limits on CI jobs only, rejected:

- A single slow test would not fail until the whole job went over its limit.

Reports only, rejected:

- A slow test would be listed in the results, and nothing would fail.

## Rationale

- Timeouts are the only hard limits that Vitest, Jest, and GitHub Actions offer.
- A failing slow test is fixed when it is added.
- The GitHub computer is slower than the developer's computer. Component tests that take 0.3 seconds on the developer's computer went over 1 second in CI.
- In CI, test files that ran at the same time competed for the processors. The first component test in two files went over 5 seconds after a new test file that loads Expo Router was added.
- GitHub Actions is free on public repositories, so a slower test step costs only time.

## Consequences

- A unit test that needs real time or real input and output fails the 1,000 ms limit, and moves to the boundary tests or uses fakes.
- A pull request job that runs longer than 10 minutes is cancelled.
- The test step in CI takes longer, because test files do not run at the same time.
- A test that is slow only on its first try, such as a test that loads a large package, passes on its retry.

## Assumptions

- 1,000 ms per unit test and 10 minutes per pull request job keep development fast. Not found in official sources as of 2026-11-30.
- Jest's 5,000 ms default timeout, Jest's 5-second slow test report, and the 360-minute default job timeout in GitHub Actions were read from page summaries, not word for word, as of 2026-11-30.

## Sources

### [testTimeout | Vitest](https://vitest.dev/config/testtimeout)

Retrieved 2026-11-30.

- Vitest has a default timeout for each test.

  > Default timeout of a test in milliseconds. Use `0` to disable timeout completely.

### [slowTestThreshold | Vitest](https://vitest.dev/config/slowtestthreshold)

Retrieved 2026-11-30.

- Vitest reports slow tests.

  > The number of milliseconds after which a test or suite is considered slow and reported as such in the results.

### Vitest 5.1.2 config types, `node_modules/vitest`

Read 2026-12-02.

- Vitest can retry only the failures with a matching error message.

  > Condition to determine if a test should be retried based on the error. Must be a RegExp tested against the error message.

### [Configuring Jest | Jest](https://jestjs.io/docs/configuration)

Retrieved 2026-11-30.

- Jest has a default test timeout and a slow test report. The values are listed under Assumptions.

### [Workflow syntax for GitHub Actions | GitHub Docs](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)

Retrieved 2026-11-30.

- A job timeout cancels a job that runs too long. The default is listed under Assumptions.

### [lint-staged | GitHub](https://github.com/lint-staged/lint-staged)

Retrieved 2026-11-30.

- lint-staged runs tasks only on staged files.

  > only runs tasks on files that include staged changes (hence the name).
