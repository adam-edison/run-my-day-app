# DR-0012: Web First

**Status:** Accepted  
**Date:** 2026-11-27

## Context

Run My Day runs on Android, iOS, and web from one Expo codebase. Development and testing on the web need no native builds, no emulators, and no app store releases. Some phone capabilities that the design depends on are not yet proven.

## Decision

Every feature is built and tested first in the Expo web build, in Chromium. Mobile work waits until the features are built, except for trials of phone capabilities.

The platforms ship in this order:

- Alpha 1: the web app only.
- Alpha 2: the Android app.
- Beta: the iOS app.

The code stays ready for phones:

- Every component is a React Native component, and all logic is in the shared core package. No web-only shortcuts are taken.
- Only the web platform shell is built. The Android and iOS parts of the platform shell, such as background audio, are built later in platform-specific files.
- Layouts are responsive from the start.

The phone capability trials run early, before features depend on their results:

- background audio with the screen locked, on Android and iOS
- on-device text-to-speech speed with ONNX Runtime
- audio starting within 100 milliseconds of its start mark on a phone
- local storage for offline use

Example: a new screen is built from React Native components and tested in the Expo web build in Chromium. The same screen runs on phones once mobile work starts.

## Alternatives Considered

Every feature on all platforms at once, rejected:

- Every feature would need native builds, emulators, and device tests.

Mobile first, rejected:

- The phone platforms would set the pace of all development.

## Rationale

- Features are built and tested in a browser, with no native builds.
- Expo presents the iteration speed of web development as a goal for React Native development.
- The trials show early whether the phones can do what the design assumes before features depend on it.
- Shared components and core code in one codebase carry over to the phones unchanged.
- Responsive layouts fit phone screens.

## Consequences

- The phone apps are not usable until mobile work starts.
- A failed trial can change the design.
- Layouts made for a desktop screen may still need changes on phones.

## Assumptions

None.

## Sources

### [Develop websites with Expo](https://docs.expo.dev/workflow/web/)

Retrieved 2026-11-27.

- React Native components run in the Expo web build.

  > React Native for web (RNW) is a set of component libraries such as `<View>`, and `<Text>`, that wrap `react-dom` primitives such as `<div>`, `<p>`, and `<img>`.

- Development on the web runs in a browser, with no native builds.

  > You can now start the dev server and develop in the browser with: …

### [Increase iteration speed with PR previews | Expo](https://expo.dev/blog/increase-iteration-speed-with-pr-previews)

Retrieved 2026-11-28.

- Expo presents the iteration speed of web development as a goal for React Native development.

  > bringing the iteration speed of web development to React Native …

### [Platform-specific extensions and module](https://docs.expo.dev/router/advanced/platform-specific-modules/)

Retrieved 2026-11-27.

- The Android and iOS parts of the platform shell are built in platform-specific files.

  > You can create platform-specific files with extensions (for example, **.android.tsx**, **.ios.tsx**, **.native.tsx**, or **.web.tsx**) outside the **src/app** directory and use them from within the **src/app** directory.

### [Deploy on mobile (ONNX Runtime)](https://onnxruntime.ai/docs/tutorials/mobile/)

Retrieved 2026-11-27.

- ONNX Runtime runs models on the phone.

  > Because the model is loaded and run on device, the model must fit on the device disk and be able to be loaded into the device’s memory.
