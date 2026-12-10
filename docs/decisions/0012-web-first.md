# DR-0012: Web First

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

Run My Day runs on Android, iOS, and web from one Expo codebase. Development and testing on the web need no native builds, no emulators, and no app store releases, and some phone capabilities that the design depends on are not yet proven. In which order are the platforms built?

## Considered Options

- Web first, with early trials of phone capabilities
- Every feature on all platforms at once
- Mobile first

## Decision Outcome

Chosen option: "Web first, with early trials of phone capabilities", because features are then built and tested in a browser, with no native builds.

### Consequences

- Good, because the trials show early whether the phones can do what the design assumes, before features depend on it. The trials cover background audio with the screen locked on Android and iOS, on-device text-to-speech speed with ONNX Runtime, audio starting within 100 milliseconds of its start mark on a phone, and local storage for offline use.
- Good, because every component is a React Native component, and all logic is in the shared core package, so shared code carries over to the phones unchanged. No web-only shortcuts are taken.
- Good, because layouts are responsive from the start, so they fit phone screens.
- Bad, because mobile work waits until the features are built, except for the trials of phone capabilities.
- Bad, because the platforms ship in order: the web app in Alpha 1, the Android app in Alpha 2, and the iOS app in Beta. The phone apps are not usable until mobile work starts.
- Bad, because only the web platform shell is built at first. The Android and iOS parts, such as background audio, are built later in platform-specific files.
- Bad, because a failed trial can change the design.
- Bad, because layouts made for a desktop screen may still need changes on phones.

## Pros and Cons of the Options

### Web first, with early trials of phone capabilities

- Good, because Expo presents the iteration speed of web development as a goal for React Native development.

### Every feature on all platforms at once

- Bad, because every feature would need native builds, emulators, and device tests.

### Mobile first

- Bad, because the phone platforms would set the pace of all development.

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
