# DR-0078: Emulators and Simulators for Automated Device Tests

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Maestro runs the device tests in GitHub Actions (DR-0010). Simulators and emulators differ from real devices in some hardware and API behavior. Where do the automated device tests run?

## Considered Options

- An Android emulator and an iOS simulator, with manual checks on real devices
- Real phones

## Decision Outcome

Chosen option: "An Android emulator and an iOS simulator, with manual checks on real devices", because Maestro runs only on iOS simulators, not on physical iPhones or iPads.

### Consequences

- Good, because Android's own battery saving, Doze and App Standby, can be tested on an emulator. The emulator tests put the emulator into Doze and App Standby and check that background audio and block-start alarms still work.
- Bad, because iPhone layout is checked only in the iOS simulator, and the manual checks run on an iPad.
- Bad, because some behavior is checked only by hand before a release, on an Android phone and an iPad: background audio with the screen locked, audio timing by ear, on-device text-to-speech speed, battery saving that a phone maker adds on top of Android, and touch and layout on a real screen.

## Pros and Cons of the Options

### An Android emulator and an iOS simulator, with manual checks on real devices

- Good, because the emulator and the simulator run in GitHub Actions.

### Real phones

- Bad, because Maestro does not run on physical iPhones or iPads.

## Assumptions

- Battery saving added by a phone maker, such as Samsung, stops background apps more than Android's own battery saving. No emulator reproduces it. Not found in official sources as of 2026-11-28.

## Sources

### [Maestro CHANGELOG.md](https://raw.githubusercontent.com/mobile-dev-inc/Maestro/main/CHANGELOG.md)

Retrieved 2026-11-27.

- Maestro does not run on physical iPhones or iPads.

  > iOS: stop listing physical iPhones as devices, and fail attempted runs early with …
  >
  > Physical iOS devices are not yet supported …

### [Testing and Debugging in Simulator](https://developer.apple.com/library/archive/documentation/IDEs/Conceptual/iOS_Simulator_Guide/TestingontheiOSSimulator/TestingontheiOSSimulator.html)

Retrieved 2026-11-27.

- Simulators don't show some behavior of a real device.

  > Finally, there are some hardware and API differences in Simulator. These differences may affect your app when testing in Simulator.
  >
  > As a result, the simulator is not an accurate test of an app's performance, memory usage, and networking speed.

- The iOS Simulator does not offer the background modes key that background audio needs.

  > Simulator APIs don't have all the features that are available on a device. For example, the APIs don't offer: …
  >
  > The `UIBackgroundModes` key

- The iOS Simulator does not show on-device speed, such as text-to-speech speed.

  > As a result, the simulator is not an accurate test of an app's performance, memory usage, and networking speed.

- Touch in the Simulator differs from touch on a real screen.

  > Also keep in mind that some user interface elements can be easier to interact with in Simulator using a mouse than when trying to interact with the app through touch on a device.

### [Audio latency | Android NDK](https://developer.android.com/ndk/guides/audio/audio-latency)

Retrieved 2026-11-28.

- Audio timing depends on the device model.

  > Round-trip audio latency varies greatly depending on device model and Android build.

### [Optimize for Doze and App Standby](https://developer.android.com/training/monitoring-device-state/doze-standby)

Retrieved 2026-11-28.

- Android's documentation tests Doze and App Standby on a virtual device as well as a hardware device.

  > Configure a hardware device or virtual device with an Android 6.0 (API level 23) or higher system image.
