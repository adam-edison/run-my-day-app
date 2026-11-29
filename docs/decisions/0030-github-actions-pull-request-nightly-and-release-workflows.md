# DR-0030: GitHub Actions Pull Request, Nightly, and Release Workflows

**Status:** Accepted  
**Date:** 2026-11-28

## Context

GitHub Actions runs the checks for Run My Day. Some checks run on each pull request, some on a schedule, and some before a release. Some checks must pass before a pull request can be merged.

* The repository is public.
* Standard GitHub-hosted runners are free for public repositories.
* Vitest runs the core and server unit tests and the server boundary tests on every commit.
* Jest runs the display tests on every commit.
* Playwright tests the exported web build on a schedule and before a release. These tests are kept off the pull request path.
* Maestro runs device tests on an Android emulator and an iOS simulator in GitHub Actions on a schedule and before a release. These tests are kept off the pull request path.
* A worktree with only non-code changes, such as docs, runs its checks in GitHub Actions on the pull request.
* The project uses ESLint, Knip, Prettier, commitlint, actionlint, and Betterleaks.

Example: a pull request changes the "Morning" routine screen. The fast checks run on the pull request. Playwright and Maestro test the change that night on `main`.

## Decision

Workflows:

* A pull request workflow runs the fast checks on each pull request.
* A scheduled workflow runs Playwright and Maestro each night at 08:00 UTC, 03:00 US Eastern time.
* The same workflow can also be started by hand at any time.
* When a scheduled run fails, the workflow opens a GitHub issue with a link to the run. GitHub also emails the failure.
* A release workflow runs the same slow checks before a release. It starts when the release pull request is opened or updated. Merging the release pull request creates the release.
* The pull request workflow skips the code jobs at the job level when only documentation or spec files change. The workflow itself always starts.

Pull request checks:

* ESLint, TypeScript type check, Prettier check, Knip, Vitest, and Jest.
* The server's boundary tests run in their own job, against a PostgreSQL service container.
* The boundary test job runs only when the pull request changes database code or the boundary tests themselves. Otherwise the job is skipped at the job level, and the required check passes.
* The other Vitest unit tests run on every pull request that changes code.
* actionlint and zizmor check the workflow files.
* commitlint checks every commit in the pull request.
* Betterleaks scans for secrets, at a pinned version.
* Every workflow caches downloaded npm packages between runs.

Required status checks on `main`:

* lint, type check, Prettier, Knip, Vitest, Jest, actionlint, zizmor, commitlint, and Betterleaks.
* Each job has a unique name across all workflows.

Scheduled and release checks:

* Playwright runs on Linux.
* Maestro Android runs on Linux.
* Maestro iOS runs on a macOS runner.

Example: a typo fix in the domain model document starts the pull request workflow. The code jobs report "skipped", and the required checks pass.

## Alternatives Considered

Everything on each pull request, rejected:

* Playwright and Maestro tests would run on the pull request path.
* macOS jobs are the slowest and most limited runners.
* GitHub states that macOS costs more than Linux on paid plans.

## Rationale

* The slow tests stay off the pull request path.
* Public repositories use standard runners for free. The nightly runs cost nothing.
* A skipped required check counts as passing.
* A workflow skipped by path or branch filters leaves its required checks pending and blocks the merge.
* Maestro iOS tests need a macOS runner because the iOS Simulator runs only on macOS with Xcode.
* commitlint documents a GitHub Actions job that checks all commits in a pull request.
* GitHub advises unique job names for required checks.

## Consequences

* A scheduled run can start late.
* Scheduled runs test only `main`.
* GitHub turns off scheduled runs in a public repository with no activity for 60 days.
* Schedules use UTC.
* Betterleaks v2 is still in development. Until the first stable v2 release, package managers and the Docker `latest` tag may still provide v1.

## Sources

### [Using GitHub CLI in workflows](https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/using-github-cli-in-workflows)

Retrieved 2026-11-28.

- Fact: A workflow can open a GitHub issue.
  > "GitHub CLI is preinstalled on all GitHub-hosted runners."
  > "gh issue create --title \"Issue report\" --body \"$NUM_OPEN_ISSUES issues remaining\" --repo $GITHUB_REPOSITORY"

### [Troubleshooting required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)

Retrieved 2026-11-28.

- Fact: A workflow skipped by path or branch filters leaves its required checks pending and blocks the merge.
  > "Associated checks stay in a "Pending" state and block merging"

### [iOS | Maestro](https://docs.maestro.dev/get-started/supported-platform/ios)

Retrieved 2026-11-28.

- Fact: Maestro runs iOS tests on a simulator managed by Xcode.
  > "Run tests on any iOS Simulator managed by Xcode."
- Fact: iOS tests depend on macOS hardware.
  > "Scaling iOS tests locally can be difficult due to macOS hardware requirements."

### [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

Retrieved 2026-11-27.

- Fact: standard GitHub-hosted runners are free in public repositories.
  > "The use of standard GitHub-hosted runners is free:"
- Fact: macOS runners cost more than Linux runners on paid usage.
  > "For example, jobs that run on Windows and macOS runners hosted by GitHub cost more to run than jobs on Linux runners."

### [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

Retrieved 2026-11-27.

- Fact: a skipped required check counts as passing.
  > "Required status checks must have a `successful`, `skipped`, or `neutral` status"
- Fact: job names must be unique when they are required checks.
  > "make sure that job names are unique across all workflows."

### [Events that trigger workflows](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows)

Retrieved 2026-11-27.

- Fact: scheduled runs can be delayed.
  > "The `schedule` event can be delayed during periods of high loads of GitHub Actions workflow runs."
- Fact: scheduled runs use only the default branch.
  > "Scheduled workflows will only run on the default branch."
- Fact: quiet public repositories lose their scheduled runs after 60 days.
  > "In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days."
- Fact: schedules use UTC.
  > "By default, scheduled workflows run in UTC."

### [actionlint](https://github.com/rhysd/actionlint)

Retrieved 2026-11-27.

- Fact: actionlint checks workflow files statically.
  > "is a static checker for GitHub Actions workflow files."

### [Guide: CI Setup (commitlint)](https://commitlint.js.org/guides/ci-setup.html)

Retrieved 2026-11-27.

- Fact: commitlint documents a GitHub Actions job for all commits in a pull request.
  > "An example of how a GitHub Actions workflow could validate the last commit message or all commit messages inside a Pull Request:"

### [Betterleaks](https://github.com/betterleaks/betterleaks)

Retrieved 2026-11-27.

- Fact: Betterleaks is a secrets scanner.
  > "Betterleaks is a configurable, fast, and thorough secrets scanner."
- Fact: version 2 is still in development.
  > "Until the first stable v2 release, package managers and the Docker `latest` tag may still provide v1."
