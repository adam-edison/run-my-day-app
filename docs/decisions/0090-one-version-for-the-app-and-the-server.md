# DR-0090: One Version for the App and the Server

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

The client, the core package, and the server live in one repository, and release-please cuts each release (DR-0031). App stores show a version to users and need a greater build number for each new build. How are the app and the server versioned?

## Considered Options

- One SemVer version for the app and the server
- Separate versions for the app and the server

## Decision Outcome

Chosen option: "One SemVer version for the app and the server", because only one number is tracked for each release.

### Consequences

- Good, because Alpha 1, Alpha 2, and Beta releases are `0.x` versions, which SemVer reserves for initial development. Release 1 is `1.0.0`.
- Good, because Expo stores the build numbers remotely and raises them on each production build, as Expo recommends. Raising the build number does not change the user-facing version.
- Bad, because a server-only change raises the app's version too.
- Bad, because SemVer requires a declared public API.
- Bad, because one version number does not keep the phones in step with the server. Each server release still accepts sync from older app versions, as the non-functional requirements state.

## Pros and Cons of the Options

### One SemVer version for the app and the server

- Good, because one number is tracked for each release.

### Separate versions for the app and the server

- Good, because a server-only change would not raise the app's version.
- Bad, because two numbers must be tracked, such as `app-v1.2.0` and `server-v1.4.0`.

## Assumptions

None.

## Sources

### [Semantic Versioning 2.0.0](https://semver.org/)

Retrieved 2026-11-27.

- SemVer requires a declared public API.

  > Software using Semantic Versioning MUST declare a public API.

- `0.y.z` is for initial development.

  > Major version zero (0.y.z) is for initial development. Anything MAY change at any time.

### [App version management (Expo)](https://docs.expo.dev/build-reference/app-versions/)

Retrieved 2026-11-27.

- The version is shown in the stores.

  > The user-facing version visible in stores.

- Storing build numbers remotely is recommended.

  > The `remote` version source is the recommended behavior from EAS CLI version `12.0.0`.

- Expo can raise build numbers on each production build.

  > Then, under the `production` build profile, you can set the `autoIncrement` property to `true`.

- Raising the build number does not change the user-facing version.

  > `autoIncrement` does not support the `version` option.

### [Version your app (Android)](https://developer.android.com/studio/publish/versioning)

Retrieved 2026-11-27.

- Each release needs a greater build number.

  > make sure that each successive release of your app uses a greater value.

- A separate version is shown to users.

  > A string used as the version number shown to users.
