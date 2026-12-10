# DR-0084: Per-Field Conflicts by Server Receipt Order

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Each device sends its changes to the server through an outbox (DR-0017). Two devices can edit the same task while offline. How are conflicting edits resolved?

## Considered Options

- Per field, where the change the server receives last wins
- Whole-row last write wins

## Decision Outcome

Chosen option: "Per field, where the change the server receives last wins", because both edits are then kept when two devices change different fields of the same task.

### Consequences

- Good, because server receipt order avoids device clocks, which drift.
- Bad, because when two devices edit the same field, only the edit the server receives last is kept.

## Pros and Cons of the Options

### Per field, where the change the server receives last wins

- Good, because offline, the phone can move a task's due date and the laptop can change its title, and both edits are kept.

### Whole-row last write wins

- Bad, because when two devices change different fields of the same task, one of the two edits would be lost.

## Assumptions

None.

## Sources

### [Clock drift - Wikipedia](https://en.wikipedia.org/wiki/Clock_drift)

Retrieved 2026-11-27.

- Device clocks drift.

  > clock drift refers to several related phenomena where a clock does not run at exactly the same rate as a reference clock.
