# DR-0031: release-please with One Version

**Status:** Accepted  
**Date:** 2026-11-28

## Context

A new version of Run My Day must be cut and numbered. The app stores need build numbers.

* commitlint enforces Conventional Commits on every commit.
* A GitHub milestone groups the work for a release, such as the MVP.
* Hand checks run before a phone app release.
* Expo Build builds the Android and iOS apps.
* The client, the core package, and the server live in one repository.

SemVer raises MAJOR for breaking changes, MINOR for features, and PATCH for fixes. Conventional Commits map onto SemVer: `fix` to PATCH, `feat` to MINOR, and `BREAKING CHANGE` to MAJOR.

App stores use two numbers. The version is shown to users. The build number identifies each build. Each Android release needs a greater build number than the last.

Example: the "Routines" milestone closes. Its `feat` commits must become a new version number. The next Android build needs a build number that Google Play has not seen.

## Decision

* release-please keeps an open release pull request that collects changes from Conventional Commits.
* Merging the release pull request updates the changelog, bumps the version, and tags the commit.
* The release pull request is merged by hand when a milestone closes. The developer decides when.
* No release is cut until Run My Day is ready for the developer's own daily use.
* The repository has one SemVer version for the app and the server.
* The alpha releases are `0.x`, starting at `0.1.0`, tagged `v0.1.0`. The alpha is the first version ready for the developer's daily use, installed through TestFlight and Play internal testing.
* The MVP is `1.0.0`, tagged `v1.0.0`. The MVP adds public store listings.
* The Expo app version is set from the release version.
* An over-the-air JavaScript fix goes through the release pull request as a PATCH release, such as `1.2.0` to `1.2.1`, before it is published through Expo Update.
* Expo stores the build numbers remotely and raises them on each production build.

Example: a `fix` commit for the "Stretch" task lands on `main`. The release pull request proposes `0.3.1`. Merging it tags `v0.3.1`, and the next production build gets a higher build number from Expo.

## Alternatives Considered

release-please with separate versions for the app and the server, rejected:

* Two numbers must be tracked, such as `app-v1.2.0` and `server-v1.4.0`.
* The app and the server must stay compatible across versions.

semantic-release, rejected:

* Every merge with a `feat` or `fix` commit can publish a release. A phone app release needs hand checks first.
* The documentation site read is marked as discontinued.

Changesets, rejected:

* Each pull request adds a file that states the version bump and a changelog line. This is a second record of each change next to the Conventional Commit.

## Rationale

* The human decides when to release by merging one pull request. This fits human review of every change.
* release-please writes the changelog and the Git tag.
* release-please reads the same Conventional Commits that commitlint already enforces.
* Expo recommends storing build numbers remotely.

## Consequences

* release-please does not publish anything. The app build and the server deploy are separate steps.
* A server-only change raises the app's version too.
* SemVer requires a declared public API.
* Raising the build number does not change the user-facing version.

## Assumptions

* A release on every merge with a `feat` or `fix` commit leaves no time for hand checks before a phone app release. Not found in official sources as of 2026-11-28.
* A Changesets file in each pull request repeats what the Conventional Commit already records. Not found in official sources as of 2026-11-28.

## Sources

### [Semantic Versioning 2.0.0](https://semver.org/)

Retrieved 2026-11-27.

- Fact: a breaking change raises MAJOR.
  > "MAJOR version when you make incompatible API changes"
- Fact: SemVer requires a declared public API.
  > "Software using Semantic Versioning MUST declare a public API."
- Fact: `0.y.z` is for initial development.
  > "Major version zero (0.y.z) is for initial development. Anything MAY change at any time."

### [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)

Retrieved 2026-11-27.

- Fact: `fix` maps to PATCH.
  > "`fix` type commits should be translated to `PATCH` releases."
- Fact: `feat` maps to MINOR.
  > "`feat` type commits should be translated to `MINOR` releases."
- Fact: a breaking change maps to MAJOR.
  > "Commits with `BREAKING CHANGE` in the commits, regardless of type, should be translated to `MAJOR` releases."

### [Release Please](https://github.com/googleapis/release-please)

Retrieved 2026-11-27.

- Fact: release-please keeps a release pull request.
  > "Rather than continuously releasing what's landed to your default branch, release-please maintains Release PRs:"
- Fact: merging the release pull request tags the commit.
  > "Tags the commit with the version number"
- Fact: it does not publish.
  > "It does not handle publication to package managers or handle complex branch management."

### [semantic-release](https://semantic-release.gitbook.io/semantic-release/)

Retrieved 2026-11-27.

- Fact: it runs after every successful build on the release branch.
  > "**semantic-release** is meant to be executed on the CI environment after every successful build on the release branch."
- Fact: this documentation site is discontinued.
  > "This documentation site is no longer maintained and has been discontinued."

### [App version management (Expo)](https://docs.expo.dev/build-reference/app-versions/)

Retrieved 2026-11-27.

- Fact: the version is shown in the stores.
  > "The user-facing version visible in stores."
- Fact: storing build numbers remotely is recommended.
  > "The `remote` version source is the recommended behavior from EAS CLI version `12.0.0`."
- Fact: Expo can raise build numbers on each production build.
  > "Then, under the `production` build profile, you can set the `autoIncrement` property to `true`."
- Fact: raising the build number does not change the user-facing version.
  > "`autoIncrement` does not support the `version` option."

### [Version your app (Android)](https://developer.android.com/studio/publish/versioning)

Retrieved 2026-11-27.

- Fact: each release needs a greater build number.
  > "make sure that each successive release of your app uses a greater value."
- Fact: a separate version is shown to users.
  > "A string used as the version number shown to users."
