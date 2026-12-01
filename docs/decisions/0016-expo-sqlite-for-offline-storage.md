# DR-0016: expo-sqlite for Offline Storage

**Status:** Accepted  
**Date:** 2026-11-27  
**Spike:** passed on 2026-11-29, tag `spike/dr-0016-tested`

## Context

Run My Day works fully offline on every platform.

Data kept on each device:

- every definition, such as tasks, routines, task views, and progressions
- the last good calendar read, covering 24 hours back to the set number of days ahead, from 2 to 90 days
- 90 days of the activity log
- 90 days of metric entries
- a cache of each computed value, such as a streak or a run count toward a level, with the inputs it was computed from
- changes made offline that the server has not yet confirmed

Data kept only on the server:

- the activity log and metric entries older than 90 days

Challenges:

- A task view filter nests groups of all-or-any conditions, which needs relational queries.
- One codebase serves Android, iOS, and web.

Browser storage facts:

- A site can request persistent storage. When Chrome grants the request, Chrome deletes the stored data only when the user chooses to.
- Chrome grants the request without a prompt, and only to a site it considers important. Otherwise, Chrome denies the request silently.
- Chrome counts an installed site as one sign of importance.

Example: the "Run 5k" level moves up after 5 runs in a row that meet its metric conditions. The phone caches the computed value "4 of 5 runs in a row." On a hike with no signal, the 5th run is completed. The phone computes the value again as 5 of 5, and the level moves up offline.

## Decision

- Client storage is expo-sqlite on Android, iOS, and web.
- One SQLite schema and one set of queries serve every platform.
- The web build requests persistent storage.
- The web build asks the user to install the app.
- The web build requests persistent storage again after installation.
- The web build checks whether persistent storage was granted.
- The status stays Proposed until the Expo web trial passes two checks:
  - A task saved in expo-sqlite is still listed after a reload with the network off.
  - Drizzle queries on expo-sqlite run in the web build.

Example: in the web build with the network off, the task "Stretch" is created and the page is reloaded. "Stretch" is still listed, read by a Drizzle query from expo-sqlite.

## Alternatives Considered

The full activity log on every device, rejected:

- Storage grows without limit: by about 26 MB a year at typical use, and by about 465 MB a year at 1,000 tasks a day.
- Partial sync is the established pattern for keeping device storage small.

expo-sqlite on phones and IndexedDB on web, rejected:

- Every query and migration would be written twice.

A sync tool that includes its own storage, such as PowerSync, TinyBase, or LiveStore, rejected:

- The storage choice would be tied to a sync choice that has not been made.

## Rationale

- One schema serves every platform.
- SQL handles the nested filter groups of task views.
- Device storage stays at about 6 MB of the activity log at typical use, and about 115 MB at 1,000 tasks a day.
- Chrome counts an installed site as a sign of importance when it decides on a persistent storage request. Asking the user to install the app raises the chance that Chrome keeps the stored data.

## Consequences

- Expo marked web support in expo-sqlite as alpha up to SDK 57.
- The SDK 58 docs no longer mark web support in expo-sqlite as alpha.
- The web build needs Metro set up for WASM files and COOP/COEP HTTP headers.
- On web, expo-sqlite runs SQLite in a web worker. The database is opened once with `openDatabaseAsync()` before any query, because `openDatabaseSync()` at page load fails while the worker is loading.
- Workbox skips files under a `node_modules` path by default. The web build exports the SQLite wasm file under such a path, so the service worker config includes it on purpose.
- A condition is evaluated on the device and on the server, and both must give the same answer.

## Assumptions

- Typical use is 40 tasks a day with 4 steps each, which records about 357 activity log rows a day. Heavy use is 1,000 tasks a day with 3 steps each, which records about 6,390 rows a day. Not found in official sources as of 2026-11-29.
- An activity log row in SQLite takes about 200 bytes, including its indexes. Not found in official sources as of 2026-11-29.

## Sources

### [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)

Retrieved 2026-11-27.

- expo-sqlite runs on Android, iOS, and web.

  > platforms: ['android', 'ios', 'macos', 'tvos', 'web', 'expo-go']

- The web build needs Metro set up for WASM files and COOP/COEP HTTP headers.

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

### [Sync Streams (PowerSync)](https://docs.powersync.com/sync/overview)

Retrieved 2026-11-27.

- Partial sync is the established pattern for keeping device storage small.

  > This enables _partial sync_: each client syncs only the relevant subset of data, instead of the entire database.

### [Shapes - Guide (Electric)](https://electric-sql.com/docs/guides/shapes)

Retrieved 2026-11-27.

- Partial sync is the established pattern for keeping device storage small.

  > Defining shapes allows you to sync just the data you want and just the data that's practical to sync onto the local device.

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
