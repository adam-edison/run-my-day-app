# DR-0010: Maestro for Device Tests

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

The Android and iOS apps include native code that Jest and Vitest cannot run, such as background audio and platform-specific files. Device tests run the built app on a device. Which tool runs the device tests?

## Considered Options

- Maestro
- Appium
- Detox

## Decision Outcome

Chosen option: "Maestro", because Maestro flows are short YAML files, and Expo documents Maestro for device tests.

### Consequences

- Good, because macOS runners are free in public repositories, so the tests cost nothing.
- Bad, because Maestro does not run on physical iPhones or iPads, only on iOS simulators.
- Bad, because iOS simulator tests need macOS runners. If the repository became private, a macOS minute would cost about 10 times a Linux minute: $0.062 against $0.006.

## Pros and Cons of the Options

### Maestro

- Good, because Maestro runs on any iOS simulator that Xcode manages.

### Appium

- Good, because it can test a real iPhone, which Maestro cannot.
- Bad, because its tests are written in code.
- Bad, because a real iPhone needs a signed WebDriverAgent.

### Detox

- Bad, because its Expo support comes from a community-maintained config plugin.
- Bad, because the Expo team removed Detox support from its own config plugins.

## Assumptions

- Appium tests run slower than Maestro tests. Not found in official sources as of 2026-11-28.

## Sources

### [iOS - Maestro documentation](https://docs.maestro.dev/get-started/supported-platform/ios)

Retrieved 2026-11-27.

- Maestro runs on iOS simulators.

  > Run tests on any iOS Simulator managed by Xcode.

### [Maestro CHANGELOG.md](https://raw.githubusercontent.com/mobile-dev-inc/Maestro/main/CHANGELOG.md)

Retrieved 2026-11-27.

- Maestro does not run on physical iPhones or iPads.

  > iOS: stop listing physical iPhones as devices, and fail attempted runs early with …
  >
  > Physical iOS devices are not yet supported …

### [Maestro documentation](https://docs.maestro.dev/)

Retrieved 2026-11-27.

- Maestro flows are YAML files.

  > Maestro is the simplest and most effective framework for painless mobile and web UI automation using intuitive YAML flows.

### [Run E2E tests on Expo Workflows with Maestro - Expo Documentation](https://docs.expo.dev/eas/workflows/examples/e2e-tests/)

Retrieved 2026-11-27.

- Expo documents Maestro for device tests.

  > In this guide, you'll learn how to run end-to-end (E2E) tests on Expo Workflows using Maestro.

### [Appium in a Nutshell - Appium Documentation](https://appium.io/docs/en/latest/intro/)

Retrieved 2026-11-27.

- Appium tests are written in code.

  > Appium aims to support automation code written in different languages (JS, Java, Python, etc.).

### [Provisioning Profile - Appium XCUITest Driver](https://appium.github.io/appium-xcuitest-driver/latest/getting-started/provisioning-profile/)

Retrieved 2026-11-27.

- A real iPhone needs a signed WebDriverAgent.

  > For real devices, Apple requires all apps to have a valid provisioning profile before they can be installed …

### [GitHub - isilher/expo-detox-config-plugin: Expo config plugin for Detox E2E testing (SDK 54+, community maintained)](https://github.com/isilher/expo-detox-config-plugin)

Retrieved 2026-11-27.

- Detox's Expo support comes from a community-maintained config plugin.

  > Expo config plugin for Detox E2E testing (SDK 54+, community maintained) …

- The Expo team removed Detox support from its own config plugins.

  > The official Expo team removed Detox support from their config-plugins repository.

### [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

Retrieved 2026-11-27.

- macOS runners are free in public repositories.

  > Standard GitHub-hosted runners in public repositories

- In a private repository, macOS minutes cost more than Linux minutes.

  > For example, jobs that run on Windows and macOS runners hosted by GitHub cost more to run than jobs on Linux runners.

### [Actions runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing)

Retrieved 2026-11-27.

- A Linux 2-core minute costs $0.006.

  > $0.006

- A macOS minute costs $0.062.

  > $0.062
