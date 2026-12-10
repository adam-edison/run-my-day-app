# DR-0004: Expo for Android, iOS, and Web

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05  
**Spike:** passed on 2026-11-29, tag `spike/dr-0004-tested`

## Context and Problem Statement

Run My Day runs on Android, iOS, and web, with the same features on every platform and full offline use. While a block runs, the app speaks announcements with on-device text-to-speech and plays sounds at exact times, which needs native code on Android and iOS. How is the client built for the three platforms?

## Considered Options

- One Expo codebase
- A separate web app and a separate React Native app
- A web app wrapped for phones with Capacitor
- Flutter

## Decision Outcome

Chosen option: "One Expo codebase", because each feature is then built once for all three platforms, with native audio and on-device model inference on Android and iOS.

### Consequences

- Good, because the client and the server share one language, TypeScript, and share its types and schemas.
- Good, because Expo's web build is exported as static files, and the separate Express server provides the API, so Expo API routes are not used.
- Bad, because some libraries work only on native, not on the web.
- Bad, because code for one platform, such as background audio, needs a platform-specific file, kept out of the client state actors.
- Bad, because a service worker can serve stale files from its cache, so updates to the web app need a clear refresh path.
- Bad, because a service worker that saves files only as they are requested leaves the app unavailable offline right after the first visit, so the web app saves its files when the service worker installs.
- Bad, because builds go through Expo Build, and app store releases go through Expo Submit.

## Pros and Cons of the Options

### One Expo codebase

- Good, because React Native for web renders the same components on the web, which maximizes code reuse.

### A separate web app and a separate React Native app

- Bad, because each screen would be built twice.

### A web app wrapped for phones with Capacitor

- Bad, because on-device text-to-speech and precise audio timing need native code.

### Flutter

- Bad, because the rest of the stack is TypeScript, and Flutter uses Dart.

## Assumptions

None.

## Sources

### [Develop websites with Expo](https://docs.expo.dev/workflow/web/)

Retrieved 2026-11-27.

- One Expo codebase renders React Native components on the web through React Native for web.

  > React Native for web (RNW) is a set of component libraries such as `<View>`, and `<Text>`, that wrap `react-dom` primitives such as `<div>`, `<p>`, and `<img>`. RNW is optional when developing for web since you can use React DOM directly, but we often recommended it when building across platforms as it maximizes code reuse.

### [Platform-specific extensions and module](https://docs.expo.dev/router/advanced/platform-specific-modules/)

Retrieved 2026-11-27.

- Code for one platform is kept in a platform-specific file.

  > You can create platform-specific files with extensions (for example, **.android.tsx**, **.ios.tsx**, **.native.tsx**, or **.web.tsx**) outside the **src/app** directory and use them from within the **src/app** directory.

### [Audio (expo-audio)](https://docs.expo.dev/versions/latest/sdk/audio/)

Retrieved 2026-11-27.

- iOS and Android each configure background audio differently.

  > Android Adds `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_MEDIA_PLAYBACK` permissions. Also declares a media playback foreground service (`AudioControlsService`) in app's **AndroidManifest.xml**.
  >
  > iOS Adds the `audio` `UIBackgroundMode` capability

### [Publish websites](https://docs.expo.dev/guides/publishing-websites/)

Retrieved 2026-11-27.

- Expo's web build is exported as static files.

  > Whether you want to serve it locally or deploy to a hosting service, you'll need to export all JavaScript and assets of a project. This is known as a static bundle.

- Expo offers API routes.

  > API routes are enabled by default with `server` output. Set `apiRoutes: false` to disable them in either mode.

### [Progressive web apps](https://docs.expo.dev/guides/progressive-web-apps/)

Retrieved 2026-11-27.

- Service workers can serve stale files from their cache.

  > If you accidentally ship a service worker that aggressively caches your website, users cannot request updates easily.

### [Contacts](https://docs.expo.dev/versions/latest/sdk/contacts/)

Retrieved 2026-11-27.

- Some libraries work only on native.

  > platforms: ['android', 'ios', 'expo-go']

### [Capacitor - Cross-platform Native Runtime for Web Apps](https://capacitorjs.com/docs)

Retrieved 2026-11-27.

- Capacitor wraps a web app for phones.

  > If it works in the browser, it probably works in a mobile app when using Capacitor. Adding native functionality is straightforward with a Plugin API for Swift on iOS, Java on Android, and JavaScript for the web.

### [FAQ (Flutter)](https://docs.flutter.dev/resources/faq)

Retrieved 2026-11-27.

- Flutter does not use TypeScript.

  > The Flutter framework is written in Dart. The underlying engine and graphics pipeline are implemented in C and C++.

### [Deploy on mobile (ONNX Runtime)](https://onnxruntime.ai/docs/tutorials/mobile/)

Retrieved 2026-11-27.

- Android and iOS get on-device model inference.

  > Because the model is loaded and run on device, the model must fit on the device disk and be able to be loaded into the device’s memory.

### [Expo Build](https://docs.expo.dev/build/introduction/)

Retrieved 2026-11-27.

- Builds go through Expo Build.

  > Expo Build is a hosted service for building app binaries for your Expo and React Native projects.

### [Submit to app stores](https://docs.expo.dev/submit/introduction/)

Retrieved 2026-11-27.

- App store releases go through Expo Submit.

  > You have two options for getting a binary into each store: submit with **Expo Submit**, or upload manually through the store's own tools.
