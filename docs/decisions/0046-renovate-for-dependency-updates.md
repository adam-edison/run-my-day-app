# DR-0046: Renovate for Dependency Updates

**Status:** Accepted  
**Date:** 2026-11-28

## Context

The repository is public on GitHub.

A dependency update is a small task. Up to 3 small tasks run beside the big task.

Renovate finds package files automatically, including in monorepos. A Renovate schedule can be set per dependency or per package manager.

The Mend Renovate app has a free tier for an unlimited number of public and private repositories.

Dependabot is built into GitHub.

Example: Expo releases a new SDK. Renovate opens one pull request that updates Expo and every related Expo package together.

## Decision

- Renovate opens the dependency update pull requests.
- Renovate groups the packages of one monorepo, such as Expo or typescript-eslint, into one pull request.
- The Dependency Dashboard lists every pending update in one issue.

Example: typescript-eslint releases new versions of its packages. Renovate opens one pull request for all of them. The Dependency Dashboard issue lists the pending update.

## Alternatives Considered

Dependabot, rejected:

- Dependabot opens one pull request per package unless a group rule is written for each package family.
- Dependabot has no dashboard of pending updates.

## Rationale

- Renovate documents monorepo grouping, a dashboard, and per-dependency schedules.
- These features keep the number of update pull requests low.
- Few update pull requests fit the limit of 3 small tasks.

## Consequences

- The Mend Renovate app is hosted by Mend, an outside company.

## Assumptions

None.

## Sources

### [Bot comparison | Renovate Docs](https://docs.renovatebot.com/bot-comparison/)

Retrieved 2026-11-27.

- Renovate groups monorepo packages in one pull request.

  > Renovate has a group:monorepos preset, that upgrades common monorepo packages in a single PR.

- Dependabot does not.

  > Dependabot does not update common monorepo packages in a single PR.

- Dependabot needs user-written groups.

  > Dependabot can group dependencies into a single PR too, but you must set your own groups first.

- Renovate has a dashboard, and Dependabot does not.

  > One big feature of Renovate is the Dependency Dashboard, which is enabled by default.
  >
  > Dependabot does not have a similar feature.

- Renovate schedules can be set per dependency.

  > You can set a schedule for Renovate, per dependency, manager, or even a global schedule.

### [Renovate Docs](https://docs.renovatebot.com/)

Retrieved 2026-11-27.

- Renovate finds package files in monorepos.

  > Renovate finds relevant package files automatically, including in monorepos.

- The Mend Renovate app is hosted by Mend.

  > Or you can use the Mend Renovate app which is hosted by Mend.

### [Mend-hosted Apps Overview | Renovate Docs](https://docs.renovatebot.com/mend-hosted/overview/)

Retrieved 2026-11-28.

- The Mend Renovate app has a free tier for public and private repositories.

  > A generous free tier, available for all across an unlimited number of public and private repositories.
