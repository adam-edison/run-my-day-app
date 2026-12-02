# DR-0062: Database Roles and Integrity Tests

**Status:** Accepted  
**Date:** 2026-11-30

## Context

The database integrity principle states that the database enforces data integrity. Every user-owned table has a user ID column and row-level security from the first migration (DR-0029). DR-0029 lets the server connect as a role that does not own the tables, or forces row-level security on the tables.

PostgreSQL facts:

- Table owners normally bypass row security. An owner becomes subject to row security with `ALTER TABLE ... FORCE ROW LEVEL SECURITY`.
- Superusers and roles with the `BYPASSRLS` attribute always bypass row security.
- Enabling row security and adding policies is the privilege of the table owner only.
- The `pg_class` catalog has `relrowsecurity`, true when a table has row security enabled, and `relforcerowsecurity`, true when row security also applies to the owner.
- By default, `pg_dump` sets `row_security` to off so that every row is dumped. If its user cannot bypass row security, `pg_dump` throws an error.

Migrations (DR-0054) change table structure and fill data for every user. Dumps (DR-0027) read every user's rows. The server's boundary tests run in Vitest against a PostgreSQL service container (DR-0030).

Supabase's docs encourage automated database tests, written with pgTAP.

Example: a pull request adds a `habits` table and forgets to enable row security. A request for user A could then read user B's habits.

## Decision

Roles:

- The owner role owns every table. The migration service and the dump job connect as the owner role.
- Row-level security is not forced, so the owner role reads every row.
- The app role does not own any table and has no `BYPASSRLS` attribute. The server connects as the app role.
- The auth role has the `BYPASSRLS` attribute and owns no table. Better Auth connects as the auth role. The auth role has privileges only on Better Auth's tables: `user`, `session`, `account`, and `verification`.
- Every table, Better Auth's tables included, has row-level security.
- The environment file has three connection strings: one for the server, one for Better Auth, and one for the migration service and the dump job.
- At startup, the server checks that its database user is the app role. When it is not, the server refuses to start.
- At startup, the server also refuses to start when its database user is a superuser or has `BYPASSRLS`.

Tests, in the server's boundary test job:

- A test reads `pg_class` and fails when a table with a user ID column does not have `relrowsecurity` on.
- A test fails when the app role owns a table or has `BYPASSRLS`.
- A test fails when the auth role has a privilege on any table other than Better Auth's tables.
- A test for each user-owned table signs in as user A and checks that user B's rows cannot be read, changed, or deleted.

Example: the pull request that adds `habits` without row security fails the `pg_class` test, which names `habits`. In another case, the server's environment file has the owner's connection string. The server stops at startup with an error that names the expected role.

## Alternatives Considered

Forcing row-level security, with `BYPASSRLS` roles for migrations and dumps, rejected:

- Migrations and dumps would need a role with `BYPASSRLS`, because a forced owner sees only the rows its policies allow.
- The startup check covers the same mistake: a server connected as the owner.

No row-level security on Better Auth's tables, read by the app role, rejected:

- Every other table has row-level security. Four tables would be exceptions in the integrity test.
- Better Auth reads its tables before a user is signed in, so a policy filtered by the request's user returns no rows. A separate role keeps row-level security on every table.

pgTAP tests, rejected:

- A PostgreSQL extension and a second test runner would be added.
- Vitest boundary tests check the same facts in the existing CI job.

## Rationale

- PostgreSQL applies the policies to the app role on every query.
- The owner role changes table structure, creates policies, and dumps every row.
- The tests catch a table without row security, an app role that skips the policies, and a policy that lets one user reach another user's rows.
- The startup check catches a server connected with the wrong connection string.

## Consequences

- The environment file has three database connection strings.
- Anyone with the auth role's connection string can read every user's sign-in data.
- Each new user-owned table needs a cross-user test.
- Anyone with the owner's connection string can read every row.

## Assumptions

- Better Auth's Drizzle adapter accepts its own database connection, separate from the server's connection. Not checked in official sources as of 2026-12-01.
- Supabase keeps its auth tables in a separate schema, read by a privileged role of its auth server. Not checked in official sources as of 2026-12-01.

## Sources

### [Supabase Realtime + RLS support (better-auth issue #1839)](https://github.com/better-auth/better-auth/issues/1839)

Retrieved 2026-12-01.

- Better Auth has no documented support for row-level security on its tables. The issue was closed as not planned. Read from a search summary, not word for word.

### [Row Security Policies | PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

Retrieved 2026-11-30.

- Table owners normally bypass row security.

  > Table owners normally bypass row security as well

- An owner can be made subject to row security.

  > a table owner can choose to be subject to row security with ALTER TABLE ... FORCE ROW LEVEL SECURITY.

- `BYPASSRLS` roles always bypass row security.

  > Superusers and roles with the BYPASSRLS attribute always bypass the row security system when accessing a table.

- Only the owner enables row security and adds policies.

  > Enabling and disabling row security, as well as adding policies to a table, is always the privilege of the table owner only.

### [pg_class | PostgreSQL](https://www.postgresql.org/docs/current/catalog-pg-class.html)

Retrieved 2026-11-30.

- `relrowsecurity` shows whether row security is enabled.

  > True if table has row-level security enabled; see pg_policy catalog

### [pg_dump | PostgreSQL](https://www.postgresql.org/docs/current/app-pgdump.html)

Retrieved 2026-11-30.

- pg_dump turns row security off to dump every row.

  > By default, pg\_dump will set row\_security to off, to ensure that all data is dumped from the table.

- pg_dump fails when its user cannot bypass row security.

  > If the user does not have sufficient privileges to bypass row security, then an error is thrown.

### [Testing Your Database | Supabase](https://supabase.com/docs/guides/database/testing)

Retrieved 2026-11-30.

- Supabase encourages automated database tests.

  > we encourage you to write automated tests
