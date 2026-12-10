# DR-0085: Stop at a Failed Outbox Entry

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Each device sends its outbox entries to the server in order, and later entries can depend on earlier ones (DR-0017). A server bug can make the server unable to apply an entry. What happens to an outbox entry that the server cannot apply?

## Considered Options

- The device stops at the failed entry and keeps it and every later entry
- The server drops the failed entry and continues
- The server sets the failed entry aside and replays it later

## Decision Outcome

Chosen option: "The device stops at the failed entry and keeps it and every later entry", because no change is lost, and after the fix the kept entries sync without the user redoing anything.

### Consequences

- Good, because the server never drops or sets aside an entry, and applies entries only in order.
- Good, because the device keeps working as it does offline.
- Good, because when the device's app version is no longer supported, the server answers "update required," and the device keeps its outbox and asks the user to update the app.
- Good, because the server records each blocked device and the error, without the outbox entries, and emails the operator about each blocked device.
- Good, because the app tells the user that the administrator has been emailed about a sync problem, and not to clear the app's data or the browser's storage.
- Good, because when a new server version starts, the server tells each blocked device to retry: through SSE to an open app, and through a visible push notification to a closed app.
- Good, because when the retry succeeds, the rest of the outbox follows in order, the app tells the user that the changes have synced, and the server deletes the blocked-device record. When the retry fails again, the device stays blocked.
- Bad, because while a device is blocked by a bug, its changes do not reach the server or the user's other devices.
- Bad, because clearing the app's data on a blocked device loses its unsynced changes.
- Bad, because Replicache warns that errors that stop the queue "block synchronization and thus should be used carefully."

## Pros and Cons of the Options

### The device stops at the failed entry and keeps it and every later entry

- Good, because applying entries only in order keeps each entry pointed at data that exists.

### The server drops the failed entry and continues

- Bad, because the user's change is lost, and the user must make it again.
- Bad, because after hours of offline changes, the user cannot remember every change to redo.
- Bad, because a user who repeats the change hits the same bug again.

### The server sets the failed entry aside and replays it later

- Bad, because later entries can depend on the set-aside one, so a replay out of order can apply to nothing.
- Bad, because each repeated attempt by the user adds another set-aside entry.

## Assumptions

None.

## Sources

### [Push Endpoint | Replicache](https://doc.replicache.dev/reference/server-push)

Retrieved 2026-11-28.

- Errors that stop the queue block synchronization.

  > Temporary errors block synchronization and thus should be used carefully.

### [Handling write validation errors | PowerSync](https://docs.powersync.com/handling-writes/handling-write-validation-errors)

Retrieved 2026-11-28.

- Replaying a set-aside entry later can conflict with newer writes.

  > If you apply a dead-lettered write later, newer writes from the same client may already be in your source database …
