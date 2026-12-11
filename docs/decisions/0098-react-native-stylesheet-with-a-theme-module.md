# DR-0098: React Native StyleSheet With a Theme Module for the Design

**Status:** Accepted  
**Date:** 2026-12-11

## Context and Problem Statement

The Run My Day design defines a light theme, a dark theme, the Outfit font, corner radii, spacing, and control heights. The client runs on the web, Android, and iOS through Expo, and the screens follow the device's light or dark setting. How does the client apply the design's styles?

## Considered Options

- React Native StyleSheet with a theme module
- Unistyles
- NativeWind

## Decision Outcome

Chosen option: "React Native StyleSheet with a theme module", because it follows the device's light or dark setting on every platform without a styling library.

### Consequences

- Good, because the design's values live in one module, so a change to the design touches one place.
- Good, because a later in-app choice of light or dark can replace the device's setting in the theme module without changing the screens.
- Good, because the Outfit font loads through Expo's own font support on every platform.
- Bad, because each component builds its styles from the current theme, which adds a few lines to each component.
- Bad, because a change of theme re-renders the screen.

## Pros and Cons of the Options

### React Native StyleSheet with a theme module

- Good, because Expo documents reading the device's color scheme from React Native and choosing styles from it.
- Good, because it adds no styling dependency.

### Unistyles

- Good, because its API looks like React Native StyleSheet, and a theme change needs no re-render.
- Bad, because it adds a native modules library.
- Bad, because it has its own web parser, so the web screens would no longer get their styles the way they do today.

### NativeWind

- Good, because the design's tokens are already in the Tailwind format.
- Bad, because the stable release uses Tailwind 3, and the release that uses Tailwind 4 is not meant for production yet.
- Bad, because the styles of every component become class strings.

## Assumptions

- A re-render on a theme change is not noticeable, because it happens only when the device setting or a later in-app choice changes. Not found in official sources as of 2026-12-11.

## Sources

### [Color themes - Expo Documentation](https://docs.expo.dev/develop/user-interface/color-themes/)

Retrieved 2026-12-11.

- React Native gives the device's color scheme.

  > To detect the color scheme in your project, use `Appearance` or `useColorScheme` from `react-native`:

- The app follows the system setting, and the web needs no extra setup.

  > `automatic`: Follow system appearance settings and notify about any change the user makes.

  > For web, no additional configuration is required.

### [Fonts - Expo Documentation](https://docs.expo.dev/develop/user-interface/fonts/)

Retrieved 2026-12-11.

- Expo loads Google Fonts at runtime on every platform.

  > Load the font file with `useFonts` hook at runtime (Android, iOS, and web).

  > Expo has first-class support for all fonts listed in Google Fonts. They are available using `@expo-google-fonts` library.

### [react-native-unistyles on GitHub](https://github.com/jpudysz/react-native-unistyles)

Retrieved 2026-12-11.

- Unistyles adds a native modules library.

  > yarn add react-native-unistyles react-native-nitro-modules

- A theme change needs no re-render.

  > No re-renders

- Unistyles has its own web parser.

  > Custom web parser, classes and pseudo classes

### [Installation - Nativewind](https://www.nativewind.dev/v5/getting-started/installation)

Retrieved 2026-12-11.

- The release that uses Tailwind 4 is not meant for production yet.

  > This is a pre-release version of Nativewind. It is not intended for production use.

  > V4 remains the stable release.

  > Nativewind v5 is a release candidate using Tailwind CSS v4 and react-native-css.
