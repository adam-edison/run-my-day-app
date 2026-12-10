# DR-0054: Database Maintenance Service for Migrations and Dumps

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-05

## Context and Problem Statement

Migrations change table structure, and dumps read every user's rows, so both need the owner login (DR-0062). The server's requests use the app role, which row-level security limits. Which service applies the migrations and writes the dumps?

## Considered Options

- One database maintenance service
- A one-off migration service and a separate backup service
- The server

## Decision Outcome

Chosen option: "One database maintenance service", because one service then has the owner login, and the server never receives it.

### Consequences

- Good, because a takeover of the server cannot change table structure, turn off row-level security, or delete the backups.
- Good, because Docker Compose starts the server only after the database maintenance service reports itself healthy, so a failed migration leaves the server stopped, not running against a half-migrated database.

## Pros and Cons of the Options

### One database maintenance service

- Good, because guides advise running migrations as a separate step, once per deploy.

### A one-off migration service and a separate backup service

- Bad, because four services would run the work that three services can do.

### The server

- Good, because Drizzle's tutorial applies the migrations when the application starts, and skips migrations that already ran.
- Bad, because the server process would need the owner login and write access to the backup folder.
- Bad, because an attacker who took over the server could change table structure, turn off row-level security, and delete the backups.

## Assumptions

None.

## Sources

### [How to run database migrations safely in production | Prisma](https://www.prisma.io/postgres/production-database-migrations)

Retrieved 2026-11-30.

- A migration is its own step, once per deploy.

  > Make the migration its own step, run once per deploy, ahead of the release.

### [Control startup and shutdown order in Compose | Docker](https://docs.docker.com/compose/how-tos/startup-order/)

Retrieved 2026-12-05.

- A service can start only after another service reports itself healthy.

  > `service_healthy`. This specifies that a dependency is expected to be “healthy”, which is defined with `healthcheck` before starting a dependent service.

### [Drizzle with Bun and PostgreSQL on Railway | Drizzle ORM](https://orm.drizzle.team/docs/tutorials/bun-railway-pg)

Retrieved 2026-12-05.

- Drizzle's tutorial applies the migrations when the application starts.

  > In this tutorial, migrations are applied automatically on application startup using `migrate()`

- Migrations that already ran are skipped.

  > It is safe to run on every startup — already applied migrations are skipped.
