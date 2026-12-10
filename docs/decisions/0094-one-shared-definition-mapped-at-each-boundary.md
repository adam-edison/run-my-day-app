# DR-0094: One Shared Definition Mapped at Each Boundary

**Status:** Accepted  
**Date:** 2026-12-08

## Context and Problem Statement

The app and the server exchange items such as tasks, and the server stores them in tables that the app cannot import. A request is made for its callers and can differ from the table, such as a user ID that never comes from a request. How are the shapes of requests, responses, and stored rows defined?

## Considered Options

- One shared definition, with each repository mapping table rows to it
- Schemas generated from the tables with drizzle-zod
- Shared schemas that the compiler checks against the tables

## Decision Outcome

Chosen option: "One shared definition, with each repository mapping table rows to it", because storage and the API can then differ without the app depending on server code.

### Consequences

- Good, because the table describes storage only, and the row types come from Drizzle.
- Good, because each mapped result is validated against the shared definition.
- Bad, because adding a field means changing the shared definition, the table, and the mapping in the repository.
- Bad, because the code can still compile when the repository does not save a field. A test for each kind of item saves it, reads it back, and compares.

## Pros and Cons of the Options

### One shared definition, with each repository mapping table rows to it

- Good, because a mapper moves data between objects and a database while keeping them independent.

### Schemas generated from the tables with drizzle-zod

- Good, because each column is written once.
- Bad, because the shared package would have to define the server's tables or import server code.
- Bad, because a request shape would start from the table, not from what callers send.

### Shared schemas that the compiler checks against the tables

- Good, because a column that differs from its schema fails the type check.
- Bad, because the shared shape is tied to the table's columns.

## Assumptions

- A test that saves an item and reads it back catches a field that is never saved. Not found in official sources as of 2026-12-08.

## Sources

### [Data Mapper | Martin Fowler](https://martinfowler.com/eaaCatalog/dataMapper.html)

Retrieved 2026-12-08.

- A mapper keeps objects, the database, and the mapper independent.

  > A layer of mappers that moves data between objects and a database while keeping them independent of each other and the mapper itself.

### [Goodies | Drizzle ORM](https://orm.drizzle.team/docs/goodies)

Retrieved 2026-12-08.

- Row types come from Drizzle.

  > Use Drizzle’s type helpers to infer `select` and `insert` models from a PostgreSQL table schema.

### [Drizzle ORM - zod](https://orm.drizzle.team/docs/zod)

Retrieved 2026-12-08.

- Generated insert schemas follow the table.

  > Defines the shape of data to be inserted into the database - can be used to validate API requests.

### [Matching an existing type | Zod](https://zod.dev/api#matching-an-existing-type)

Retrieved 2026-12-08.

- Zod can check a schema against an existing type.

  > Pass it to `z.toZod<T>()` and TypeScript checks that the schema's output type is exactly `T`.
