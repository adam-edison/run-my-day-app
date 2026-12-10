# DR-0020: No TanStack Query

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

Each device keeps its own copy of the data in expo-sqlite, and the Sync actor sends changes to the server through the outbox and fetches changes from the server. TanStack Query fetches server data for screens and keeps a cached copy of it. How do screens get their data?

## Considered Options

- Screens read only from the device's own database, and only the Sync actor calls the server
- TanStack Query for every screen
- TanStack Query for data older than 90 days only

## Decision Outcome

Chosen option: "Screens read only from the device's own database, and only the Sync actor calls the server", because each device then has one copy of the data.

### Consequences

- Good, because every call to the server goes through the Sync actor, and the outbox retries failed sends of the changes queued on the device.
- Good, because one library fewer is maintained.
- Bad, because the Sync actor fetches activity log events and metric entries older than the history kept on each device (DR-0083) from the server, so they can be viewed only online.
- Bad, because the Sync actor fetches computed values over a longer window than that history from the server, so offline the device shows only the last cached value (DR-0052).

## Pros and Cons of the Options

### Screens read only from the device's own database, and only the Sync actor calls the server

- Good, because reads of data that is already in the device's database are local, so those reads need no loading states, refetches, or retries.

### TanStack Query for every screen

- Bad, because TanStack Query would keep a second copy on top of the device's database, and the two copies could disagree.

### TanStack Query for data older than 90 days only

- Bad, because a second way to call the server would be added beside the Sync actor.

## Assumptions

None.

## Sources

### [Overview | TanStack Query React Docs](https://tanstack.com/query/latest/docs/framework/react/overview)

Retrieved 2026-11-27.

- TanStack Query fetches server data for screens and keeps a cached copy of it.

  > makes fetching, caching, synchronizing and updating server state in your web applications a breeze …

- TanStack Query is built for data held on a server.

  > Is persisted remotely in a location you may not control or own …
