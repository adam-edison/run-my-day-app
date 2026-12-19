# DR-0106: Ignore a Repeated Outbox Entry by Its Entry ID

**Status:** Accepted  
**Date:** 2026-12-16

## Context and Problem Statement

Each device resends an outbox entry until it gets the server's answer (DR-0017). An entry can reach the server and the answer can still be lost, for example when the page reloads or the connection drops. Without a check, the server applies that change again, so a task is completed twice. How does the server recognize an outbox entry that it has already applied?

## Considered Options

- Each change carries its outbox entry ID, and the server keeps the IDs it has applied
- The server keeps the number of the last entry applied from each device
- The server applies a repeated entry again

## Decision Outcome

Chosen option: "Each change carries its outbox entry ID, and the server keeps the IDs it has applied", because each change can be checked on its own, with no device identity or entry numbering.

### Consequences

- Good, because a resent entry changes nothing, and the server answers it as applied.
- Good, because the server saves the entry ID in the same transaction as the change, so the change and its record are saved together or not at all.
- Good, because the operation IDs that new tasks and routines already carry become entry IDs.
- Bad, because the server stores one row for each applied entry.

## Pros and Cons of the Options

### Each change carries its outbox entry ID, and the server keeps the IDs it has applied

- Good, because it follows the idempotency keys of payment APIs, which a client chooses for each request.
- Bad, because each change request gains an ID field.

### The server keeps the number of the last entry applied from each device

- Good, because the server keeps one number for each device, as Replicache does.
- Bad, because the server has to know each device, and each device has to number its entries without gaps.

### The server applies a repeated entry again

- Good, because nothing is added.
- Bad, because a repeated completion, step done, or undo changes the data a second time.

## Assumptions

None.

## Sources

### [Idempotent requests | Stripe API Reference](https://docs.stripe.com/api/idempotent_requests)

Retrieved 2026-12-16.

- A client-chosen key lets a client retry a request without applying it twice.

  > Then, if a connection error occurs, you can safely repeat the request without risk of creating a second object or performing the update twice.

### [Push Endpoint | Replicache](https://doc.replicache.dev/reference/server-push)

Retrieved 2026-12-16.

- Replicache ignores a mutation at or below the client's last mutation ID.

  > All mutations with `id`s less than or equal to the client's current `lastMutationID` must be ignored.
