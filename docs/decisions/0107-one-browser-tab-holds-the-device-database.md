# DR-0107: One Browser Tab Holds the Device Database, and Another Tab Can Take It Over

**Status:** Accepted  
**Date:** 2026-12-17

## Context and Problem Statement

On the web, each device keeps its tasks and routines in a SQLite database in the browser's private file storage. That database allows one connection at a time, so a second tab of the same browser cannot open it. Which tab of a browser uses the device database?

## Considered Options

- The first tab holds the database, and a later tab offers to take it over
- Every tab opens the database through a storage layer that allows several connections
- A later tab works online only, without the device database

## Decision Outcome

Chosen option: "The first tab holds the database, and a later tab offers to take it over", because it keeps the database setup unchanged and gives every open tab a clear way to become the working tab.

### Consequences

- Good, because one tab writes the database and sends the outbox, so two tabs never send the same entry at once.
- Good, because the browser's lock ends with the tab, so a closed or crashed tab never keeps the database.
- Bad, because a later tab shows only the message and the button until the person moves the app to it.
- Bad, because the tab that gives up the database reloads to free its files.

## Pros and Cons of the Options

### The first tab holds the database, and a later tab offers to take it over

- Good, because the Web Locks API lets tabs of one origin agree on which tab holds a resource.
- Bad, because only one tab of a browser shows the app at a time.

### Every tab opens the database through a storage layer that allows several connections

- Good, because every tab shows the app at the same time.
- Bad, because the app would replace the storage layer that its SQLite library ships, and each tab would need to see the other tabs' changes.

### A later tab works online only, without the device database

- Good, because every tab shows the app.
- Bad, because the later tab would need the online-only data path that the device database replaced, and it would not work offline.

## Assumptions

- The SQLite library that the app uses on the web opens its files with a storage layer that allows one connection. Not found in official sources as of 2026-12-17.
- The browser releases a tab's lock when the tab closes or crashes. Not found in official sources as of 2026-12-17.

## Sources

### [Web Locks API | MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)

Retrieved 2026-12-17.

- A lock held by one tab blocks the same lock in every other tab of the origin.

  > While held, no other script executing in the same origin can acquire the same lock, which allows a web app running in multiple tabs or workers to coordinate work and the use of resources.

### [wa-sqlite examples | GitHub](https://github.com/rhashimoto/wa-sqlite/tree/master/src/examples)

Retrieved 2026-12-17.

- The access handle pool storage layer allows one connection.

  > Operation is restricted to a single wa-sqlite instance, so multiple connections are not supported.
