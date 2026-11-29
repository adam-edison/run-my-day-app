# DR-0046: Renovate for Dependency Updates

**Status:** Accepted  
**Date:** 2026-11-28

## Context

The repository is public on GitHub, as recorded in DR-0001.

A dependency update is a small task. Up to 3 small tasks run beside the big task, as recorded in DR-0014.

Renovate finds package files automatically, including in monorepos. Its latest version, 45.3.2, was published on 2026-11-27. A Renovate schedule can be set per dependency or per package manager.

The Mend Renovate app has a free tier for an unlimited number of public and private repositories.

Dependabot is built into GitHub.

Example: Expo releases a new SDK. Renovate opens one pull request that updates `expo` and every related `expo-*` package together.

## Decision

* Renovate opens the dependency update pull requests.
* The `group:monorepos` preset groups the packages of one monorepo, such as Expo or typescript-eslint, into one pull request.
* The Dependency Dashboard lists every pending update in one issue.

## Alternatives Considered

Dependabot, rejected:

* Dependabot opens one pull request per package unless a group rule is written for each package family, such as `expo*`.
* Dependabot has no dashboard of pending updates.

## Rationale

* Renovate documents monorepo grouping, a dashboard, and per-dependency schedules.
* These features keep the number of update pull requests low.
* Few update pull requests fit the limit of 3 small tasks.

## Consequences

* The Mend Renovate app is hosted by Mend, an outside company.

## Sources

### [Bot comparison | Renovate Docs](https://docs.renovatebot.com/bot-comparison/)

Retrieved 2026-11-27.

- Fact: Renovate groups monorepo packages in one pull request.
  > "Renovate has a group:monorepos preset, that upgrades common monorepo packages in a single PR."
- Fact: Dependabot does not.
  > "Dependabot does not update common monorepo packages in a single PR."
- Fact: Dependabot needs user-written groups.
  > "Dependabot can group dependencies into a single PR too, but you must set your own groups first."
- Fact: Renovate has a dashboard, and Dependabot does not.
  > "One big feature of Renovate is the Dependency Dashboard, which is enabled by default."
  > "Dependabot does not have a similar feature."
- Fact: Renovate schedules can be set per dependency.
  > "You can set a schedule for Renovate, per dependency, manager, or even a global schedule."

### [Renovate Docs](https://docs.renovatebot.com/)

Retrieved 2026-11-27.

- Fact: Renovate finds package files in monorepos.
  > "Renovate finds relevant package files automatically, including in monorepos."
- Fact: The Mend Renovate app is hosted by Mend.
  > "Or you can use the Mend Renovate app which is hosted by Mend."

### [Mend-hosted Apps Overview | Renovate Docs](https://docs.renovatebot.com/mend-hosted/overview/)

Retrieved 2026-11-28.

- Fact: The Mend Renovate app has a free tier for public and private repositories.
  > "A generous free tier, available for all across an unlimited number of public and private repositories."

### [npm registry: renovate](https://www.npmjs.com/package/renovate)

Retrieved 2026-11-27.

- Fact: Renovate's latest version is 45.3.2.
  > "version = '45.3.2'"
  > "time.modified = '2026-11-27T17:48:50.669Z'"
