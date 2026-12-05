# DR-0054: Self-Hosted Deployment and Updates

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-05

## Context

Local hosting and self-hosting run the server and PostgreSQL with Docker Compose (DR-0024). Each release publishes a server image to GitHub Container Registry. The server serves the web build (DR-0026). The web build loads the Kokoro model, the voices, and the ONNX runtime files from the server, and from no outside server (DR-0022). The fp32 model is 326 MB.

A self-hosted server runs on a Mac mini, which is arm64, or on a rented server, which is usually amd64 (DR-0024).

The repository has one SemVer version for the app and the server (DR-0031). In local hosting and self-hosting, the database maintenance service writes a `pg_dump` every hour (DR-0027).

The server's requests use a database login that row-level security limits. Migrations need the owner login, which can change table structure and read every row (DR-0062).

Facts about updates and migrations:

- Immich updates with Docker Compose pull and up. Immich limits breaking changes to major versions and asks users to read the release notes first.
- Watchtower, a tool for automatic container updates, was archived on December 17, 2025, and is no longer maintained.
- Drizzle applies migrations with the Drizzle Kit command-line tool, or from application code at runtime.
- Drizzle's tutorial applies the migrations when the application starts, and skips migrations that already ran.
- Guides advise taking a backup first, and running migrations as a separate step, once per deploy.
- Docker Compose can start a service only after another service reports itself healthy.

Example: a self-hoster on a Mac mini runs v1.4.0 and reads the release notes for v1.5.0. The release adds a column to the tasks table.

## Decision

Server image:

- The server image includes the web speech files: the Kokoro model, the voices, the ONNX runtime files, and kokoro-js.
- The release workflow publishes the image for arm64 and amd64.

Updates:

- Each self-hosted install pins the server image to one version, such as v1.4.0.
- Self-hosters update by hand. They read the release notes, change the pinned version, and pull and start the new image with Docker Compose.
- Breaking changes are limited to major versions.

Migrations:

- Self-hosting runs three containers: PostgreSQL, the database maintenance service, and the server.
- The database maintenance service is the only service that has the owner login.
- When the database maintenance service starts, it first writes a dump to the backup folder. It then applies the migrations, and then reports itself ready.
- The dump is encrypted with age, as DR-0027 states for every dump.
- The server starts only after the database maintenance service reports itself ready.
- When the dump or a migration fails, the database maintenance service stops, and the server does not start.

Example: at 14:40 the self-hoster changes the pinned version to v1.5.0 and starts the update. The database maintenance service writes a dump at 14:40, adds the column, and reports itself ready. The server then starts on v1.5.0. If the migration had failed, the server would not start, and the 14:40 dump would restore the data.

## Alternatives Considered

Downloading the speech files on the server's first start into a volume, rejected:

- The first start would need internet access and an outside host for the files.
- A lost volume would download the files again.
- Immich's machine-learning container downloads its models on first use and caches them.

Automatic updates with Watchtower, rejected:

- Watchtower is archived and no longer maintained.
- An update with breaking changes could arrive before the self-hoster reads its release notes.

The server applies the migrations when the server starts, rejected:

- The server process would need the owner password.
- An attacker who took over the server could change table structure and turn off row-level security.

A one-off migration service and a separate backup service, rejected:

- Four services would run the work that three services can do.

Relying on the hourly dumps before a migration, rejected:

- Changes since the last hourly dump that no device still has would be lost after a bad migration.

## Rationale

- An image with the speech files installs and starts with no outside download.
- One image for arm64 and amd64 serves a Mac mini and a rented server.
- A pinned version changes only when the self-hoster changes it.
- A dump right before the migration keeps every change up to the update.
- A failed migration leaves the server stopped, not running against a half-migrated database.
- The server never receives the owner login, so a takeover of the server cannot change table structure.

## Consequences

- The server image is about 330 MB larger.
- Self-hosters must update by hand, and they read the release notes for each update.
- Each update writes one extra dump to the backup folder.
- The hosted version's deployment is not decided by this record.

## Assumptions

- Docker reuses an unchanged image layer with the speech files across image versions, so an update downloads those files again only when they change. Not found in official sources as of 2026-11-30.

## Sources

### [Upgrading | Immich](https://docs.immich.app/install/upgrading)

Retrieved 2026-11-30.

- Immich updates with Docker Compose pull and up.

  > docker compose pull && docker compose up -d

- Immich limits breaking changes to major versions.

  > We intend for breaking changes, including those to the API or deployment, to be limited to major version releases.

- Users read the release notes before an update.

  > you should read the release notes and account for any breaking changes noted

### [containrrr/watchtower | GitHub](https://github.com/containrrr/watchtower)

Retrieved 2026-11-30.

- Watchtower is archived and no longer maintained.

  > This repository was archived by the owner on Dec 17, 2025. It is now read-only.

### [Drizzle ORM - Migrations](https://orm.drizzle.team/docs/migrations)

Retrieved 2026-11-30.

- Drizzle applies migrations with the Drizzle Kit command-line tool.

  > and then apply them to the database with `drizzle-kit migrate` commands.

- Drizzle can apply migrations from application code at runtime.

  > you can apply them to the database during runtime of your application

### [Drizzle with Bun and PostgreSQL on Railway | Drizzle ORM](https://orm.drizzle.team/docs/tutorials/bun-railway-pg)

Retrieved 2026-12-05.

- Drizzle's tutorial applies the migrations when the application starts.

  > In this tutorial, migrations are applied automatically on application startup using `migrate()`

- Migrations that already ran are skipped.

  > It is safe to run on every startup — already applied migrations are skipped.

### [Control startup and shutdown order in Compose | Docker](https://docs.docker.com/compose/how-tos/startup-order/)

Retrieved 2026-12-05.

- A service can start only after another service reports itself healthy.

  > `service_healthy`. This specifies that a dependency is expected to be “healthy”, which is defined with `healthcheck` before starting a dependent service.

### [How to run database migrations safely in production | Prisma](https://www.prisma.io/postgres/production-database-migrations)

Retrieved 2026-11-30.

- A backup comes before a migration.

  > Take a backup or snapshot, then run the one line for your tool, once, from a machine or CI job

- A migration is its own step, once per deploy.

  > Make the migration its own step, run once per deploy, ahead of the release.

### [immich-machine-learning-cpu for Unraid](https://ca.unraid.net/apps/immich-machine-learning-cpu-1pb2o6r116189j)

Retrieved 2026-11-30.

- Immich's machine-learning container downloads its models on first use.

  > Models are downloaded on first use and cached.
