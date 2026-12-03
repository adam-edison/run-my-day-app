# DR-0031: release-please with One Version

**Status:** Accepted  
**Date:** 2026-11-28

## Context

A new version of Run My Day must be cut and numbered. The app stores need build numbers.

- commitlint enforces Conventional Commits on every commit.
- A GitHub milestone groups the work for a release, such as Alpha 1.
- Hand checks run before a phone app release.
- Expo Build builds the Android and iOS apps.
- The client, the core package, and the server live in one repository.

SemVer raises MAJOR for breaking changes, MINOR for features, and PATCH for fixes. Conventional Commits map onto SemVer: `fix` to PATCH, `feat` to MINOR, and `BREAKING CHANGE` to MAJOR.

App stores use two numbers. The version is shown to users. The build number identifies each build. Each Android release needs a greater build number than the last.

Example: the "Routines" milestone closes. Its `feat` commits must become a new version number. The next Android build needs a build number that Google Play has not seen.

## Decision

- release-please keeps an open release pull request that collects changes from Conventional Commits.
- Merging the release pull request updates the changelog, bumps the version, and tags the commit.
- The release pull request is merged by hand when a milestone closes. The developer decides when.
- A GitHub App that the developer owns opens and updates the release pull request. The checks on the release pull request start without a click.
- No release is cut until Run My Day is ready for the developer's own daily use.
- The release bot is turned off until Alpha 1 is nearly done. No release pull request is open until then.
- The repository has one SemVer version for the app and the server.
- Alpha 1, Alpha 2, and Beta releases are `0.x`, starting at `0.1.0`, tagged `v0.1.0`. Alpha 1 is the first version ready for the developer's daily use.
- Release 1 is `1.0.0`, tagged `v1.0.0`. Release 1 adds public store listings.
- The Expo app version is set from the release version.
- An over-the-air JavaScript fix goes through the release pull request as a PATCH release, such as `1.2.0` to `1.2.1`, before it is published through Expo Update.
- Expo stores the build numbers remotely and raises them on each production build.

Example: a `fix` commit for the "Stretch" task lands on `main`. The release pull request proposes `0.3.1`. Merging it tags `v0.3.1`, and the next production build gets a higher build number from Expo.

## Alternatives Considered

release-please with separate versions for the app and the server, rejected:

- Two numbers must be tracked, such as `app-v1.2.0` and `server-v1.4.0`.
- The app and the server must stay compatible across versions.

semantic-release, rejected:

- Every merge with a `feat` or `fix` commit can publish a release. A phone app release needs hand checks first.
- The documentation site read is marked as discontinued.

Changesets, rejected:

- Each pull request adds a file that states the version bump and a changelog line. This is a second record of each change next to the Conventional Commit.

GitHub's built-in workflow token for the release pull request, rejected:

- The developer must approve the workflow runs on the release pull request before the checks start.

A personal access token for the release pull request, rejected:

- The release pull request comes from the developer's account. The developer cannot approve their own pull request.
- The stored token works until its end date. A token can have no end date.

## Rationale

- A release pull request that stays open until Alpha 1 is clutter. The release bot is turned off for that reason.
- The developer wants as much of the release as possible to be automatic.
- The release pull request comes from the GitHub App. The developer can approve it.
- Each token that the GitHub App makes expires after one hour.
- The human decides when to release by merging one pull request. This fits human review of every change.
- release-please writes the changelog and the Git tag.
- release-please reads the same Conventional Commits that commitlint already enforces.
- Expo recommends storing build numbers remotely.

## Consequences

- release-please does not publish anything. The app build and the server deploy are separate steps.
- The GitHub App's private key must be kept secret. Anyone with the key can make new tokens.
- A server-only change raises the app's version too.
- SemVer requires a declared public API.
- Raising the build number does not change the user-facing version.

## Assumptions

- A release on every merge with a `feat` or `fix` commit leaves no time for hand checks before a phone app release. Not found in official sources as of 2026-11-28.
- A Changesets file in each pull request repeats what the Conventional Commit already records. Not found in official sources as of 2026-11-28.

## Sources

### [Semantic Versioning 2.0.0](https://semver.org/)

Retrieved 2026-11-27.

- a breaking change raises MAJOR.

  > MAJOR version when you make incompatible API changes

- SemVer requires a declared public API.

  > Software using Semantic Versioning MUST declare a public API.

- `0.y.z` is for initial development.

  > Major version zero (0.y.z) is for initial development. Anything MAY change at any time.

### [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)

Retrieved 2026-11-27.

- `fix` maps to PATCH.

  > `fix` type commits should be translated to `PATCH` releases.

- `feat` maps to MINOR.

  > `feat` type commits should be translated to `MINOR` releases.

- a breaking change maps to MAJOR.

  > Commits with `BREAKING CHANGE` in the commits, regardless of type, should be translated to `MAJOR` releases.

### [Release Please](https://github.com/googleapis/release-please)

Retrieved 2026-11-27.

- release-please keeps a release pull request.

  > Rather than continuously releasing what's landed to your default branch, release-please maintains Release PRs: …

- merging the release pull request tags the commit.

  > Tags the commit with the version number

- it does not publish.

  > It does not handle publication to package managers or handle complex branch management.

### [GITHUB_TOKEN (GitHub)](https://docs.github.com/en/actions/concepts/security/github_token)

Retrieved 2026-12-02.

- checks on a pull request opened with the built-in token wait for approval.

  > when a workflow using `GITHUB_TOKEN` creates or updates a pull request, the resulting `pull_request` event creates workflow runs in an **approval-required** state.

- a GitHub App token or a personal access token avoids the wait.

  > If you need workflow runs from workflow-created pull requests to execute without requiring approval, use a GitHub App installation access token or a personal access token instead of `GITHUB_TOKEN` when creating or updating the pull request.

### [Generating an installation access token for a GitHub App (GitHub)](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)

Retrieved 2026-12-02.

- a GitHub App's token expires after one hour.

  > The installation access token will expire after 1 hour.

### [Managing your personal access tokens (GitHub)](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)

Retrieved 2026-12-02.

- a personal access token can have no end date.

  > Infinite lifetimes are allowed but may be blocked by a maximum lifetime policy set by your organization or enterprise owner.

### [Approving a pull request with required reviews (GitHub)](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)

Retrieved 2026-12-02.

- an author cannot approve their own pull request.

  > Pull request authors cannot approve their own pull requests.

### [semantic-release](https://semantic-release.gitbook.io/semantic-release/)

Retrieved 2026-11-27.

- it runs after every successful build on the release branch.

  > **semantic-release** is meant to be executed on the CI environment after every successful build on the release branch.

- this documentation site is discontinued.

  > This documentation site is no longer maintained and has been discontinued.

### [App version management (Expo)](https://docs.expo.dev/build-reference/app-versions/)

Retrieved 2026-11-27.

- the version is shown in the stores.

  > The user-facing version visible in stores.

- storing build numbers remotely is recommended.

  > The `remote` version source is the recommended behavior from EAS CLI version `12.0.0`.

- Expo can raise build numbers on each production build.

  > Then, under the `production` build profile, you can set the `autoIncrement` property to `true`.

- raising the build number does not change the user-facing version.

  > `autoIncrement` does not support the `version` option.

### [Version your app (Android)](https://developer.android.com/studio/publish/versioning)

Retrieved 2026-11-27.

- each release needs a greater build number.

  > make sure that each successive release of your app uses a greater value.

- a separate version is shown to users.

  > A string used as the version number shown to users.
