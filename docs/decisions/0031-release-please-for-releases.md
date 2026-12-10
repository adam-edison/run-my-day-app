# DR-0031: release-please for Releases

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

commitlint enforces Conventional Commits on every commit, and Conventional Commits map onto SemVer: `fix` to PATCH, `feat` to MINOR, and `BREAKING CHANGE` to MAJOR. Hand checks run before a phone app release, and the developer wants as much of each release as possible to be automatic. Which tool cuts and numbers releases?

## Considered Options

- release-please
- semantic-release
- Changesets

## Decision Outcome

Chosen option: "release-please", because it keeps an open release pull request, and the developer decides when to release by merging that pull request.

### Consequences

- Good, because merging the release pull request updates the changelog, bumps the version, and tags the commit.
- Good, because release-please reads the same Conventional Commits that commitlint already enforces.
- Good, because the human decision to release is one merge, which fits human review of every change.
- Bad, because release-please does not publish anything. The app build and the server deploy are separate steps.
- Bad, because the release pull request is merged by hand when a milestone closes.
- Bad, because no release is cut until Run My Day is ready for the developer's own daily use.

## Pros and Cons of the Options

### release-please

- Good, because it maintains a release pull request instead of releasing each change that lands on the default branch.

### semantic-release

- Good, because it automates the whole release, including the next version number, the release notes, and publishing.
- Bad, because every merge with a `feat` or `fix` commit can publish a release, while a phone app release needs hand checks first.
- Bad, because the documentation site is marked as discontinued.

### Changesets

- Good, because it manages versions and changelogs with a focus on monorepos.
- Bad, because each pull request adds a file that states the version bump and a changelog line, which is a second record of each change next to the Conventional Commit.

## Assumptions

- A release on every merge with a `feat` or `fix` commit leaves no time for hand checks before a phone app release. Not found in official sources as of 2026-11-28.
- A Changesets file in each pull request repeats what the Conventional Commit already records. Not found in official sources as of 2026-11-28.

## Sources

### [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)

Retrieved 2026-11-27.

- `fix` maps to PATCH.

  > `fix` type commits should be translated to `PATCH` releases.

- `feat` maps to MINOR.

  > `feat` type commits should be translated to `MINOR` releases.

- A breaking change maps to MAJOR.

  > Commits with `BREAKING CHANGE` in the commits, regardless of type, should be translated to `MAJOR` releases.

### [Release Please](https://github.com/googleapis/release-please)

Retrieved 2026-11-27.

- release-please keeps a release pull request.

  > Rather than continuously releasing what's landed to your default branch, release-please maintains Release PRs: …

- Merging the release pull request tags the commit.

  > Tags the commit with the version number

- release-please does not publish.

  > It does not handle publication to package managers or handle complex branch management.

### [semantic-release on GitHub](https://github.com/semantic-release/semantic-release)

Retrieved 2026-12-06.

- semantic-release automates the whole release, including the next version number, the release notes, and publishing.

  > automates the whole package release workflow including: determining the next version number, generating the release notes, and publishing the package.

### [Changesets on GitHub](https://github.com/changesets/changesets)

Retrieved 2026-12-06.

- Changesets manages versions and changelogs with a focus on monorepos.

  > A tool to manage versioning and changelogs with a focus on monorepos

### [semantic-release](https://semantic-release.gitbook.io/semantic-release/)

Retrieved 2026-11-27.

- semantic-release runs after every successful build on the release branch.

  > **semantic-release** is meant to be executed on the CI environment after every successful build on the release branch.

- This documentation site is discontinued.

  > This documentation site is no longer maintained and has been discontinued.
