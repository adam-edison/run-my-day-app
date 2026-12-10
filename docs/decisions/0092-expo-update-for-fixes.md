# DR-0092: Expo Update for Fixes

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

A new phone build waits for a build and for store processing before it reaches the Android phone and the iPad. An over-the-air update can change JavaScript, styling, and images, but not native code or the Expo SDK version. How do bug fixes reach the phone apps?

## Considered Options

- Expo Update for fixes that touch no native code
- No over-the-air updates

## Decision Outcome

Chosen option: "Expo Update for fixes that touch no native code", because a JavaScript fix then reaches the phones without waiting for a build and store processing.

### Consequences

- Good, because the runtime version uses the fingerprint policy, which changes the runtime version whenever native code changes, so an update never reaches a build with different native code.
- Good, because the free plan includes a set number of monthly active users at no cost.
- Good, because one update channel serves TestFlight and Play internal testing builds, and a second channel serves the store builds. A build's channel is fixed at build time, and any channel can point to any branch of updates.
- Bad, because updates carry bug fixes only, never new features, since Apple guideline 2.5.2 forbids downloaded code that introduces or changes features.
- Bad, because each fix goes through the release pull request as a PATCH release, such as `1.2.0` to `1.2.1`, before it is published through Expo Update (DR-0031).
- Bad, because a change to native code still needs a new build.

## Pros and Cons of the Options

### Expo Update for fixes that touch no native code

- Good, because the Apple Developer Program License Agreement allows an app to download interpreted code that does not change the app's primary purpose.
- Good, because Google Play allows code that runs in an interpreter.

### No over-the-air updates

- Bad, because every fix waits for a build and store processing.

## Assumptions

- Apple guideline 2.5.2 allows over-the-air updates that fix bugs. Not found in official sources as of 2026-11-28.

## Sources

### [Expo Update](https://docs.expo.dev/eas-update/introduction/)

Retrieved 2026-11-27.

- Updates change only the non-native pieces.

  > enabling an app to update its own non-native pieces (such as JS, styling, and images) over-the-air …

- Native changes need a new binary.

  > Anything that requires a new app binary version …

### [Runtime versions and updates](https://docs.expo.dev/eas-update/runtime-versions/)

Retrieved 2026-11-27.

- Runtime versions match updates to native code.

  > Runtime versions are a property that guarantees compatibility between a build's native code and an update.

- The fingerprint policy follows native changes.

  > This will increment the runtime version whenever anything that may impact the native runtime changes …

### [Manage branches and channels with EAS CLI](https://docs.expo.dev/eas-update/eas-cli/)

Retrieved 2026-11-27.

- Channels are set at build time.

  > Channels are specified at build time and exist inside a build's native code.

- Any channel can link to any branch.

  > With Expo Update, we can link any channel to any branch …

### [Expo Services pricing](https://expo.dev/pricing)

Retrieved 2026-11-27.

- The free plan includes a set number of monthly active users, with no overage.

  > The Free plan has no update overage pricing; it is limited to its included monthly active users.

### [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

Retrieved 2026-11-27.

- Guideline 2.5.2 forbids downloaded code that changes features.

  > may not download, install, or execute code which introduces or changes features or functionality of the app …

### [Apple Developer Program License Agreement](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)

Retrieved 2026-11-28.

- An app may download interpreted code that does not change the app's primary purpose.

  > Interpreted code may be downloaded to an Application but only so long as such code: (a) does not change the primary purpose of the Application by providing features or functionality that are inconsistent with the intended and advertised purpose of the Application …

### [Device and Network Abuse](https://support.google.com/googleplay/android-developer/answer/9888379)

Retrieved 2026-11-27.

- Google Play allows code that runs in an interpreter.

  > code that runs in a virtual machine or an interpreter where either provides indirect access to Android APIs …
