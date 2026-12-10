# DR-0030: GitHub Actions Pull Request, Nightly, and Release Workflows

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

GitHub Actions runs the checks for Run My Day, and the repository is public. The Playwright tests of the web build and the Maestro device tests are slow, and the Maestro iOS tests need a macOS runner. Which checks run on each pull request, and which run later?

## Considered Options

- Fast checks on each pull request, and the Playwright and Maestro tests each night and before a release
- Every check on each pull request
- Only new or changed boundary tests on each pull request

## Decision Outcome

Chosen option: "Fast checks on each pull request, and the Playwright and Maestro tests each night and before a release", because the slow tests stay off the pull request path, so they do not slow down merges.

### Consequences

- Good, because the release workflow runs the same slow tests on the release pull request before a release.
- Good, because the pull request jobs Basic checks and Code checks are the required status checks on `main`. They always run, because a skipped required check counts as passing, while a workflow skipped by path filters leaves its required checks pending and blocks the merge.
- Bad, because a change that breaks a Playwright or Maestro test reaches `main` before the nightly run finds the break.
- Bad, because a scheduled run can start late, and it tests only `main`.
- Bad, because GitHub turns off scheduled runs in a public repository after a long time with no activity.
- Bad, because the Maestro iOS tests need a macOS runner, since the iOS Simulator runs only on macOS with Xcode.

## Pros and Cons of the Options

### Fast checks on each pull request, and the Playwright and Maestro tests each night and before a release

- Good, because standard GitHub-hosted runners are free in public repositories, so the nightly runs cost nothing.

### Every check on each pull request

- Good, because a change that breaks a Playwright or Maestro test would be found before the merge.
- Bad, because the Playwright and Maestro tests would run on the pull request path.
- Bad, because GitHub states that macOS runners cost more than Linux runners on paid plans.

### Only new or changed boundary tests on each pull request

- Good, because a pull request would run fewer slow tests than with every check, while each new or changed boundary test still runs before the merge.
- Bad, because a code change can break an older boundary test, and the mistake would reach `main` before a test found it.

## Assumptions

None.

## Sources

### [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

Retrieved 2026-11-27.

- Standard GitHub-hosted runners are free in public repositories.

  > The use of standard GitHub-hosted runners is free: …

- macOS runners cost more than Linux runners on paid usage.

  > For example, jobs that run on Windows and macOS runners hosted by GitHub cost more to run than jobs on Linux runners.

### [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

Retrieved 2026-11-27.

- A skipped required check counts as passing.

  > Required status checks must have a `successful`, `skipped`, or `neutral` status …

### [Troubleshooting required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)

Retrieved 2026-11-28.

- A workflow skipped by path or branch filters leaves its required checks pending and blocks the merge.

  > Associated checks stay in a "Pending" state and block merging …

### [Events that trigger workflows](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows)

Retrieved 2026-11-27.

- Scheduled runs can be delayed.

  > The `schedule` event can be delayed during periods of high loads of GitHub Actions workflow runs.

- Scheduled runs use only the default branch.

  > Scheduled workflows will only run on the default branch.

- Quiet public repositories lose their scheduled runs.

  > In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days.

### [iOS | Maestro](https://docs.maestro.dev/get-started/supported-platform/ios)

Retrieved 2026-11-28.

- Maestro runs iOS tests on a simulator managed by Xcode.

  > Run tests on any iOS Simulator managed by Xcode.

- iOS tests depend on macOS hardware.

  > Scaling iOS tests locally can be difficult due to macOS hardware requirements.
