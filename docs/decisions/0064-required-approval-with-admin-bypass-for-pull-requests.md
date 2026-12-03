# DR-0064: Required Approval with Admin Bypass for Pull Requests

**Status:** Accepted  
**Date:** 2026-11-30

## Context

The human review principle states that a human reviews every line of code and documentation. The developer reviews and merges each pull request (DR-0050). AI agents open pull requests through one script, from the developer's GitHub account (DR-0050). The developer is the only admin of the repository.

GitHub facts:

- Pull request authors cannot approve their own pull requests.
- A ruleset can require a pull request, passing status checks, and a number of approving reviews before a merge.
- A ruleset's bypass list can include repository admins. The bypass can be limited to pull requests only, so the admin still opens a pull request.
- Rulesets are available in public repositories with GitHub Free.
- Pushing a branch and merging a pull request both need the Contents write permission, so a token cannot push without being able to merge.

Claude Code facts:

- Deny rules are evaluated before ask and allow rules.
- Bash patterns that constrain command arguments are fragile. A deny rule does not match the same program by its path or inside `sh -c`.

Example: an agent finishes a ticket and opens a pull request from the developer's account. The developer cannot approve it, because the developer is its author.

## Decision

- The approval ruleset on `main` requires one approving review. The developer, the only admin, is on its bypass list, for pull requests only.
- The checks ruleset on `main` requires a pull request, the required status checks (DR-0030), and a branch that has the latest `main`. Nobody is on its bypass list.
- Every change reaches `main` through a pull request. The developer reviews the pull request and merges it with the bypass.
- Agents open pull requests from the developer's account, through the DR-0050 script.
- The project's Claude Code settings deny agents the command that merges a pull request and the option that uses the admin bypass.
- The developer approves an outside contributor's pull request and merges it without the bypass.

Example: an agent opens a pull request, and the required checks pass. The developer reviews it and merges it with the admin bypass. Another agent tries to merge a pull request, and Claude Code denies the command. An outside contributor opens a pull request from a fork. The developer approves it and merges it.

## Alternatives Considered

A GitHub App as the agents' identity, with agents in a dev container, rejected:

- The dev container adds setup, a container for each parallel agent, and phone testing outside the container.
- The developer does not treat an agent acting with the developer's login as a risk to protect against.

The Claude Code sandbox on the developer's Mac, rejected:

- It covers shell commands only, and its docs do not state that it blocks the macOS keychain where `gh` stores its login.

One ruleset for the approval and the checks, rejected:

- The developer's bypass would skip the checks and the latest `main` too.

No ruleset, rejected:

- A direct push to `main` would skip the pull request and its checks.

## Rationale

- The checks ruleset makes every change go through a pull request with passing checks and the latest `main`.
- A merge needs an approval or the developer's deliberate bypass, so no merge happens by accident.
- Outside contributors have no write access, so GitHub stops them from pushing to `main` or merging.

## Consequences

- GitHub cannot tell an agent with the developer's login from the developer. Stopping an agent from merging depends on Claude Code's deny rules.
- An agent with the developer's login has the developer's admin rights in the repository.
- Each pull request from an agent shows the developer as its author, and its comments come from the developer's account.

## Assumptions

None.

## Sources

### [Approving a pull request with required reviews | GitHub Docs](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)

Retrieved 2026-11-30.

- An author cannot approve their own pull request.

  > Pull request authors cannot approve their own pull requests.

### [Available rules for rulesets | GitHub Docs](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)

Retrieved 2026-11-30.

- Required status checks must pass before a merge.

  > all required status checks must pass before collaborators can merge changes into the branch or tag

### [Creating rulesets for a repository | GitHub Docs](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)

Retrieved 2026-11-30.

- A bypass limited to pull requests still requires a pull request.

  > The selected actor is now required to open a pull request to make changes to a repository

### [About rulesets | GitHub Docs](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)

Retrieved 2026-11-30.

- Rulesets are available in public repositories on GitHub Free.

  > Rulesets are available in public repositories with GitHub Free and GitHub Free for organizations, and in public and private repositories with GitHub Pro

### [Permissions required for fine-grained personal access tokens | GitHub Docs](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens)

Retrieved 2026-11-30.

- Merging a pull request needs Contents write.

  > | `PUT /repos/{owner}/{repo}/pulls/{pull_number}/merge` | write |

### [Permissions | Claude Code](https://code.claude.com/docs/en/permissions)

Retrieved 2026-11-30.

- Deny rules are evaluated first.

  > Rules are evaluated in order: deny, then ask, then allow.

- Bash patterns on arguments are fragile.

  > Bash permission patterns that try to constrain command arguments are fragile.
