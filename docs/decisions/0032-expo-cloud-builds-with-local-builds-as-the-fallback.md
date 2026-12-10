# DR-0032: Expo Cloud Builds with Local Builds as the Fallback

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

One Expo codebase serves Android, iOS, and web, and the app needs native code for audio, on-device text-to-speech, AlarmKit, and exact alarms. Expo renamed EAS Build to Expo Build, and Expo's free plan includes a limited number of cloud builds. How are the Android and iOS binaries built?

## Considered Options

- Expo Build in Expo's cloud on the free plan, with local builds when the free quota runs out
- Local builds only

## Decision Outcome

Chosen option: "Expo Build in Expo's cloud on the free plan, with local builds when the free quota runs out", because cloud builds need no Mac, and local builds keep releases possible after the free cloud quota runs out.

### Consequences

- Good, because Expo Submit works on macOS, Linux, and Windows, so no Mac is needed to submit iOS builds.
- Good, because Expo Submit sends iOS builds to TestFlight and Android builds to the Google Play internal testing track, which covers one tester without public store listings.
- Good, because before Release 1, the phone apps stay in TestFlight and Play internal testing. Release 1 adds public listings on the App Store and Google Play, and users of local hosting and self-hosting then get the phone app from the stores.
- Bad, because free cloud builds wait in a low-priority queue and stop after a time limit.
- Bad, because local builds run on the developer's computer, and a local iOS build needs Xcode, which installs only on macOS. The iOS fallback therefore needs the developer's Mac.
- Bad, because submitting to the App Store needs a paid Apple Developer account, with a yearly fee. The fee is paid at the start of Beta.
- Bad, because Google Play charges a one-time registration fee, which is paid at the start of Alpha 2.

## Pros and Cons of the Options

### Expo Build in Expo's cloud on the free plan, with local builds when the free quota runs out

- Good, because Expo Build is a hosted build service.
- Good, because Expo's billing FAQ gives local builds as the way to keep building after the monthly quota is used.

### Local builds only

- Bad, because each local run builds one platform.
- Bad, because local builds have no caching.

## Assumptions

- Local Expo builds have no caching. Not found in official sources as of 2026-12-05.

## Sources

### [Expo Services pricing](https://expo.dev/pricing)

Retrieved 2026-11-27.

- The services were renamed.

  > EAS Build is now Expo Build, EAS Update is now Expo Update …

- The free plan has a build cap.

  > Up to 15 Android and 15 iOS builds

- Free builds stop after a time limit.

  > 45-minute build timeout

### [Expo Build](https://docs.expo.dev/build/introduction/)

Retrieved 2026-11-27.

- Expo Build is a hosted build service.

  > Expo Build is a hosted service that builds app binaries …

- Local builds are possible.

  > Use local builds with `eas build --local` to run builds on your machine.

### [Billing FAQ | Expo](https://docs.expo.dev/billing/faq/)

Retrieved 2026-11-28.

- Local builds keep building possible after the monthly free quota is used.

  > To keep building without waiting for the reset, upgrade to the Starter plan or run builds locally.

### [Run Expo Build locally with local flag](https://docs.expo.dev/build-reference/local-builds/)

Retrieved 2026-11-27. The Xcode quote was retrieved 2026-12-06.

- Local builds run one platform at a time.

  > You can only build for a specific platform (option `all` is disabled).

- A local production build needs Xcode.

  > To create a production build locally, you need Android Studio and Xcode installed on your computer.

### [Xcode system requirements (Apple)](https://developer.apple.com/xcode/system-requirements/)

Retrieved 2026-12-06.

- Xcode installs on macOS. The table lists the macOS versions supported for each Xcode version.

  > The version of macOS supported to install this version of Xcode.

### [Submit to the Apple App Store with Expo Submit](https://docs.expo.dev/submit/ios/)

Retrieved 2026-11-27.

- No Mac is needed to submit.

  > Expo Submit works on macOS, Linux, and Windows, so you don't need a Mac to ship iOS builds.

- A paid Apple account is needed.

  > A paid Apple Developer account is required to submit apps to the Apple App Store.

### [Submit to app stores](https://docs.expo.dev/submit/introduction/)

Retrieved 2026-11-27.

- The first Android release goes to internal testing.

  > the default `eas submit` command creates the first release on the internal testing track …

### [Set up an open, closed, or internal test](https://support.google.com/googleplay/android-developer/answer/9845334)

Retrieved 2026-11-27.

- An internal test covers a small group of testers.

  > An internal test can have up to 100 testers per app.

### [Apple Developer Program](https://developer.apple.com/programs/)

Retrieved 2026-11-27.

- The membership has a yearly fee.

  > $99 annual membership

### [Get started with Play Console](https://support.google.com/googleplay/android-developer/answer/6112435)

Retrieved 2026-11-27.

- Google Play charges a one-time fee.

  > There is a US$25 one-time registration fee.
