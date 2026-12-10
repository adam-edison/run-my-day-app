# DR-0071: A Dump Before Each Migration

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

A bad migration can damage data, and a dump is the way to restore it (DR-0027). Local hosting and self-hosting already write a dump every hour. Which dump restores the data after a bad migration?

## Considered Options

- A dump right before the migrations
- The latest hourly dump

## Decision Outcome

Chosen option: "A dump right before the migrations", because that dump keeps every change up to the update.

### Consequences

- Good, because a failed dump stops the update before any migration runs.
- Bad, because each update writes one extra dump to the backup folder.

## Pros and Cons of the Options

### A dump right before the migrations

- Good, because guides advise taking a backup before a migration.

### The latest hourly dump

- Bad, because changes since the last hourly dump that no device still has would be lost after a bad migration.

## Assumptions

None.

## Sources

### [How to run database migrations safely in production | Prisma](https://www.prisma.io/postgres/production-database-migrations)

Retrieved 2026-11-30.

- A backup comes before a migration.

  > Take a backup or snapshot, then run the one line for your tool, once, from a machine or CI job
