# DR-0016: expo-sqlite for Offline Storage

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05  
**Spike:** passed on 2026-11-29, tag `spike/dr-0016-tested`

## Context and Problem Statement

Run My Day works fully offline on Android, iOS, and web, from one codebase. A task view filter nests groups of all-or-any conditions, which needs relational queries. What stores the data on each device?

## Considered Options

- expo-sqlite on Android, iOS, and web
- expo-sqlite on phones and IndexedDB on web
- A sync tool that includes its own storage, such as PowerSync, TinyBase, or LiveStore

## Decision Outcome

Chosen option: "expo-sqlite on Android, iOS, and web", because one SQLite schema and one set of queries then serve every platform.

### Consequences

- Good, because SQL handles the nested filter groups of task views.
- Good, because the web build requests persistent storage, asks the user to install the app, requests persistent storage again after installation, and checks whether it was granted. Chrome counts an installed site as a sign of importance, so installing raises the chance that Chrome keeps the stored data.
- Bad, because Expo marked web support in expo-sqlite as alpha up to SDK 57. The SDK 58 docs no longer mark it as alpha.
- Bad, because on web, expo-sqlite needs extra bundler setup and extra HTTP headers from the web server.
- Bad, because Chrome grants a persistent storage request only to a site it considers important, and otherwise denies it silently.

## Pros and Cons of the Options

### expo-sqlite on Android, iOS, and web

- Good, because expo-sqlite runs on Android, iOS, and web.
- Good, because Drizzle runs queries on expo-sqlite.

### expo-sqlite on phones and IndexedDB on web

- Bad, because every query and migration would be written twice.

### A sync tool that includes its own storage, such as PowerSync, TinyBase, or LiveStore

- Bad, because the storage choice would be tied to a sync choice that had not been made.

## Assumptions

None.

## Sources

### [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)

Retrieved 2026-11-27.

- expo-sqlite runs on Android, iOS, and web.

  > platforms: ['android', 'ios', 'macos', 'tvos', 'web', 'expo-go']

- On web, expo-sqlite needs extra bundler setup and extra HTTP headers from the web server.

  > To use `expo-sqlite` on web, you need to configure Metro bundler to support **wasm** files and add HTTP headers to allow [`SharedArrayBuffer`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer) usage.
  >
  > If you deploy your app to web hosting services, you will also need to add the `Cross-Origin-Embedder-Policy` and `Cross-Origin-Opener-Policy` headers to your web server.

### [Expo SQLite (SDK 57)](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/)

Retrieved 2026-11-27.

- Expo marked web support in expo-sqlite as alpha up to SDK 57.

  > Web support is in [alpha](https://docs.expo.dev/more/release-statuses.md#alpha) and may be unstable.

### [[docs] Remove alpha status from expo-sqlite web, patch-project, and DOM components (expo/expo#48539)](https://github.com/expo/expo/pull/48539)

Retrieved 2026-11-27.

- The SDK 58 docs no longer mark web support in expo-sqlite as alpha.

  > remove alpha or experiment tag for expo-sqlite web, patch-project and some features in dom components

### [Persistent storage | web.dev](https://web.dev/articles/persistent-storage)

Retrieved 2026-11-27.

- When Chrome grants a persistent storage request, Chrome deletes the stored data only when the user chooses to.

  > Persistent storage is kept by the browser, even if storage is running low. It's only deleted if the user chooses to remove it using their site settings.

- Chrome grants the request without a prompt, and only to a site it considers important. Otherwise, Chrome denies the request silently.

  > Chrome, and most other Chromium-based browsers automatically handle the permission request, and do not show any prompts to the user. Instead, if a site is considered important, the persistent storage permission is automatically granted, otherwise it is silently denied.

- Chrome counts an installed site as one sign of importance.

  > The heuristics to determine if a site is important include: …
  >
  > Has the site been installed or bookmarked?

- A denied request can be made again later.

  > If the request was denied, it can be requested again later and will be evaluated using the same heuristics.

### [Drizzle ORM - Expo SQLite](https://orm.drizzle.team/docs/connect-expo-sqlite)

Retrieved 2026-11-27.

- Drizzle runs queries on expo-sqlite.

  > Drizzle ORM has the best in class toolkit for Expo SQLite: …

### [PowerSync Docs](https://docs.powersync.com/intro/powersync-overview)

Retrieved 2026-11-27.

- PowerSync is a sync tool that includes its own storage.

  > PowerSync keeps in-app SQLite synced with your backend so apps update across users and devices in real time, respond instantly, and continue working offline.

### [TinyBase](https://tinybase.org/)

Retrieved 2026-11-27.

- TinyBase is a sync tool that includes its own storage.

  > TinyBase is a reactive in-memory data store with persistence and synchronization for local-first JavaScript and TypeScript apps that need to feel instant, work offline, and stay consistent when they come back online.

### [LiveStore: Local-first data layer for high-performance apps](https://livestore.dev/)

Retrieved 2026-11-27.

- LiveStore is a sync tool that includes its own storage.

  > LiveStore is a next-generation state management framework based on reactive SQLite and git-inspired syncing (via event-sourcing).
