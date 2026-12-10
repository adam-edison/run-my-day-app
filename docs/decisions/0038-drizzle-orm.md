# DR-0038: Drizzle ORM

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

Each device stores data in expo-sqlite, with one SQLite schema and one set of queries on every platform, and the server stores data in PostgreSQL. Expo apps must bundle their SQL migrations, and screens must update without a manual refresh when data changes. Which ORM do the server and the devices use?

## Considered Options

- Drizzle
- Prisma
- Kysely

## Decision Outcome

Chosen option: "Drizzle", because Drizzle documents an expo-sqlite driver with bundled migrations and live queries.

### Consequences

- Bad, because Drizzle's expo-sqlite page does not mention the web, and web use goes through expo-sqlite's WebAssembly build.
- Bad, because the web build of SQLite has no full-text search.

## Pros and Cons of the Options

### Drizzle

- Good, because Drizzle has a native expo-sqlite driver.
- Good, because Drizzle runs migrations on the device from SQL files bundled into the app as strings.
- Good, because Drizzle live queries make any Drizzle query reactive.

### Prisma

- Bad, because Prisma 7 uses a client without Rust, which needs a driver adapter for every database.
- Bad, because Prisma's React Native and Expo support is a preview feature in Early Access.
- Bad, because the npm `latest` tag of `prisma` is a release candidate, 8.0.0-rc.36.

### Kysely

- Bad, because Kysely is a typed SQL query builder, not an ORM.
- Bad, because Kysely's list of official dialects has no expo-sqlite dialect.
- Bad, because Kysely's migration CLI is not part of the core.

## Assumptions

None.

## Sources

### [Upgrade to Prisma ORM 7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7)

Retrieved 2026-11-28.

- Prisma 7 uses a client without Rust.

  > Upgrade to the new `prisma-client` provider which uses the new Rust-free client.

- Prisma 7 needs a driver adapter for every database.

  > The way to create a new Prisma Client has changed to require a driver adapter for all databases.

### [prisma/react-native-prisma on GitHub](https://github.com/prisma/react-native-prisma)

Retrieved 2026-11-28.

- Prisma's React Native and Expo support is in Early Access.

  > Early Access: Prisma ORM for React Native and Expo

- Prisma's React Native support is a preview feature.

  > React Native support is currently a preview feature …

### [Introduction | Kysely](https://kysely.dev/docs/intro)

Retrieved 2026-11-28.

- Kysely is a typed SQL query builder.

  > a type-safe and autocompletion-friendly TypeScript SQL query builder …

### [Migrations | Kysely](https://kysely.dev/docs/migrations)

Retrieved 2026-11-28.

- Kysely's migration CLI is not part of the core.

  > It is not part of the core, and your mileage may vary.

### [Drizzle ORM - Expo SQLite](https://orm.drizzle.team/docs/connect-expo-sqlite)

Retrieved 2026-11-27.

- Drizzle has an expo-sqlite driver.

  > Native ORM driver for Expo SQLite.

- Migrations must be bundled into the app.

  > Expo / React Native requires you to have SQL migrations bundled into the app and we've got you covered.

- Migration files are bundled as strings.

  > It's necessary to bundle SQL migration files as string directly to your bundle.

- Drizzle live queries make any Drizzle query reactive.

  > With `useLiveQuery` hook you can make any Drizzle query reactive: …

### [SQLite | Expo Documentation](https://docs.expo.dev/versions/latest/sdk/sqlite/)

Retrieved 2026-11-27.

- The web build of SQLite has no full-text search.

  > On web, expo-sqlite uses a prebuilt WebAssembly build of SQLite without full-text search (FTS).
