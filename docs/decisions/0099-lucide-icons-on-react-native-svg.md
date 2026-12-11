# DR-0099: Lucide Icons on react-native-svg

**Status:** Accepted  
**Date:** 2026-12-11

## Context and Problem Statement

The Run My Day design draws each icon as a thin-line SVG, and its icons look almost the same as Lucide's. The client runs on the web, Android, and iOS through Expo. How does the client draw icons?

## Considered Options

- Lucide icons on react-native-svg
- The design's own SVG drawings on react-native-svg
- Expo's vector icon fonts

## Decision Outcome

Chosen option: "Lucide icons on react-native-svg", because it gives ready-made icons that match the design on every platform, so new screens need no hand-copied drawings.

### Consequences

- Good, because the logo is Lucide's sunrise icon, so every icon in the app comes from one set.
- Bad, because the client depends on two libraries for icons.
- Bad, because each icon has to be imported from its own path, or the web build would include every icon.

## Pros and Cons of the Options

### Lucide icons on react-native-svg

- Good, because Expo supports react-native-svg on Android, iOS, and the web.
- Good, because each icon is a component, and its size, color, and line width are set in the code.

### The design's own SVG drawings on react-native-svg

- Good, because each icon would match the design exactly.
- Bad, because each new icon would be copied from the design and checked by hand.

### Expo's vector icon fonts

- Bad, because the icon fonts do not match the design's drawings.
- Bad, because Expo plans to deprecate the package.

## Assumptions

- Lucide's icons are close enough to the design's drawings that users do not notice the difference. This rests on a side-by-side comparison, and no official source describes it. Not found in official sources as of 2026-12-11.

## Sources

### [Svg - Expo Documentation (SDK 58)](https://docs.expo.dev/versions/v58.0.0/sdk/svg/)

Retrieved 2026-12-11.

- Expo supports react-native-svg on Android, iOS, and the web.

  > Android, iOS, macOS, tvOS, Web, Included in Expo Go

### [Getting started - React Native – Lucide](https://lucide.dev/guide/react-native/getting-started)

Retrieved 2026-12-11.

- Lucide draws its icons with react-native-svg.

  > First, ensure that you have `react-native-svg` (version between 12 and 15) installed.

  > Each icon can be imported as a React component, which renders an `react-native-svg` element.

### [Optimizations - React Native – Lucide](https://lucide.dev/guide/react-native/advanced/optimizations)

Retrieved 2026-12-11.

- Each icon has to be imported from its own path, or the web build would include every icon.

  > On **web exports** it can be a problem, because the Metro bundler is currently not very good at tree-shaking barrel imports and may include **all** icons in your final bundle.

  > Because each icon lives in its own file, the bundler only ever includes the icons you explicitly import.

### [Moving away from @expo/vector-icons](https://expo.dev/blog/moving-away-from-expo-vector-icons)

Retrieved 2026-12-11.

- Expo plans to deprecate the package.

  > we will be deprecating `@expo/vector-icons` in a future release of Expo SDK.
