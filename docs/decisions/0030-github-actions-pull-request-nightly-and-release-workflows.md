# DR-0030: GitHub Actions Pull Request, Nightly, and Release Workflows

**Status:** Accepted  
**Date:** 2026-11-28

## Context

GitHub Actions runs the checks for Run My Day. Some checks run on each pull request, some on a schedule, and some before a release. Some checks must pass before a pull request can be merged.

- The repository is public.
- Standard GitHub-hosted runners are free for public repositories.
- Vitest runs the related unit tests before each commit. It runs every unit, API, and boundary test before each push.
- Jest runs the related component tests before each commit, and every component test before each push.
- Playwright tests the exported web build on a schedule and before a release. These tests are kept off the pull request path.
- Maestro runs device tests on an Android emulator and an iOS simulator in GitHub Actions on a schedule and before a release. These tests are kept off the pull request path.
- A worktree with only non-code changes, such as docs, runs its checks in GitHub Actions on the pull request.
- The project uses ESLint, Knip, Prettier, commitlint, actionlint, and Betterleaks.

Example: a pull request changes the "Morning" routine screen. The fast checks run on the pull request. Playwright and Maestro test the change that night on `main`.

## Decision

Workflows:

- A pull request workflow runs the fast checks on each pull request.
- A scheduled workflow runs Playwright and Maestro each night at 08:00 UTC. 08:00 UTC is 03:00 US Eastern time in winter and 04:00 in summer.
- The same workflow can also be started by hand at any time.
- When a scheduled run fails, the workflow opens a GitHub issue with a link to the run. GitHub also emails the failure.
- A release workflow runs the same slow checks before a release. It starts when the release pull request is opened or updated. Merging the release pull request creates the release.

Pull request checks:

- Each pull request runs two jobs at the same time: basic checks and code checks.
- The basic checks always run. They are the Prettier check, the jscpd check, and the Betterleaks secret scan.
- The basic checks include actionlint and zizmor only when a workflow file changes.
- The code checks run only when a file other than a document or a spec changes. They are ESLint, the type check, Knip, and every unit, component, API, and boundary test.
- Commit messages are not checked on GitHub. The commit hook checks them (DR-0045).

Required status checks on `main`:

- Basic checks and code checks.
- Each job has a unique name across all workflows.

Scheduled and release checks:

- Playwright runs on Linux.
- Maestro Android runs on Linux.
- Maestro iOS runs on a macOS runner.

Example: a pull request fixes a typo in the domain model document. The basic checks run. The code job skips its checks and passes.

## Alternatives Considered

Everything on each pull request, rejected:

- Playwright and Maestro tests would run on the pull request path.
- macOS jobs are the slowest and most limited runners.
- GitHub states that macOS costs more than Linux on paid plans.

One job for each check, rejected:

- Each job sets up its own machine, and up to 11 jobs would run for one pull request.
- A Free account runs at most 20 jobs at once.

Only new or changed boundary tests on each pull request, rejected:

- A code change can break an older boundary test. The mistake would reach `main` before a test found it.

## Rationale

- The slow tests stay off the pull request path, so they do not slow down merges.
- Public repositories use standard runners for free. The nightly runs cost nothing.
- All checks together are fast, so a job for each check would spend most of its time on setup.
- A change to sign-in code can break an older boundary test, so every boundary test runs when code changes.
- A workflow skipped by path or branch filters leaves its required checks pending and blocks the merge.
- Maestro iOS tests need a macOS runner because the iOS Simulator runs only on macOS with Xcode.
- GitHub advises unique job names for required checks.

## Consequences

- A scheduled run can start late.
- Scheduled runs test only `main`.
- GitHub turns off scheduled runs in a public repository with no activity for 60 days.
- Schedules use UTC.
- Betterleaks v2 is still in development. Until the first stable v2 release, package managers and the Docker `latest` tag may still provide v1.

## Assumptions

None.

## Sources

### [Using GitHub CLI in workflows](https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/using-github-cli-in-workflows)

Retrieved 2026-11-28.

- A workflow can open a GitHub issue.

  > GitHub CLI is preinstalled on all GitHub-hosted runners.
  >
  > gh issue create --title "Issue report" --body "$NUM_OPEN_ISSUES issues remaining" --repo $GITHUB_REPOSITORY

### [Troubleshooting required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)

Retrieved 2026-11-28.

- A workflow skipped by path or branch filters leaves its required checks pending and blocks the merge.

  > Associated checks stay in a "Pending" state and block merging …

### [iOS | Maestro](https://docs.maestro.dev/get-started/supported-platform/ios)

Retrieved 2026-11-28.

- Maestro runs iOS tests on a simulator managed by Xcode.

  > Run tests on any iOS Simulator managed by Xcode.

- iOS tests depend on macOS hardware.

  > Scaling iOS tests locally can be difficult due to macOS hardware requirements.

### [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

Retrieved 2026-11-27.

- standard GitHub-hosted runners are free in public repositories.

  > The use of standard GitHub-hosted runners is free: …

- macOS runners cost more than Linux runners on paid usage.

  > For example, jobs that run on Windows and macOS runners hosted by GitHub cost more to run than jobs on Linux runners.

### [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

Retrieved 2026-11-27.

- a skipped required check counts as passing.

  > Required status checks must have a `successful`, `skipped`, or `neutral` status …

- job names must be unique when they are required checks.

  > make sure that job names are unique across all workflows.

### [Events that trigger workflows](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows)

Retrieved 2026-11-27.

- scheduled runs can be delayed.

  > The `schedule` event can be delayed during periods of high loads of GitHub Actions workflow runs.

- scheduled runs use only the default branch.

  > Scheduled workflows will only run on the default branch.

- quiet public repositories lose their scheduled runs after 60 days.

  > In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days.

- schedules use UTC.

  > By default, scheduled workflows run in UTC.

### [actionlint](https://github.com/rhysd/actionlint)

Retrieved 2026-11-27.

- actionlint checks workflow files statically.

  > is a static checker for GitHub Actions workflow files.

### [Betterleaks](https://github.com/betterleaks/betterleaks)

Retrieved 2026-11-27.

- Betterleaks is a secrets scanner.

  > Betterleaks is a configurable, fast, and thorough secrets scanner.

- version 2 is still in development.

  > Until the first stable v2 release, package managers and the Docker `latest` tag may still provide v1.
