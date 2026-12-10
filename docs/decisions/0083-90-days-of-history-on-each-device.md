# DR-0083: 90 Days of History on Each Device

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Each device stores its data in expo-sqlite and works fully offline (DR-0016). The activity log and metric entries grow with every task run, and computed values such as streaks need them. How much of the activity log and metric entries does each device keep?

## Considered Options

- The latest 90 days on each device, with older data only on the server
- The full activity log on every device

## Decision Outcome

Chosen option: "The latest 90 days on each device, with older data only on the server", because device storage then stays at about 6 MB of the activity log at typical use, and about 115 MB at 1,000 tasks a day.

### Consequences

- Good, because a device caches each computed value with its inputs, so a value such as a streak moves on offline.
- Bad, because a condition is evaluated on the device and on the server, and both must give the same answer.

## Pros and Cons of the Options

### The latest 90 days on each device, with older data only on the server

- Good, because partial sync is the established pattern for keeping device storage small.

### The full activity log on every device

- Bad, because storage grows without limit: by about 26 MB a year at typical use, and by about 465 MB a year at 1,000 tasks a day.

## Assumptions

- Typical use is 40 tasks a day with 4 steps each, which records about 357 activity log rows a day. Heavy use is 1,000 tasks a day with 3 steps each, which records about 6,390 rows a day. Not found in official sources as of 2026-11-29.
- An activity log row in SQLite takes about 200 bytes, including its indexes. Not found in official sources as of 2026-11-29.

## Sources

### [Sync Streams (PowerSync)](https://docs.powersync.com/sync/overview)

Retrieved 2026-11-27.

- Partial sync is the established pattern for keeping device storage small.

  > This enables _partial sync_: each client syncs only the relevant subset of data, instead of the entire database.

### [Shapes - Guide (Electric)](https://electric-sql.com/docs/guides/shapes)

Retrieved 2026-11-27.

- Partial sync is the established pattern for keeping device storage small.

  > Defining shapes allows you to sync just the data you want and just the data that's practical to sync onto the local device.
