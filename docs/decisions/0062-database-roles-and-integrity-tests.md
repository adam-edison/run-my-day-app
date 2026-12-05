# DR-0062: Database Roles and Integrity Tests

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-05

## Context

The database integrity principle states that the database enforces data integrity. Every user-owned table has a user ID column and row-level security from the first migration (DR-0029). DR-0029 lets the server connect as a role that does not own the tables, or forces row-level security on the tables.

PostgreSQL facts:

- Table owners normally bypass row security. An owner becomes subject to row security when row security is forced on the table.
- Superusers and roles with the attribute to bypass row security always bypass row security.
- Enabling row security and adding policies is the privilege of the table owner only.
- By default, pg_dump turns row security off so that every row is dumped. When the pg_dump user cannot bypass row security, pg_dump fails.

Migrations (DR-0054) change table structure and fill data for every user. Dumps (DR-0027) read every user's rows. The server's boundary tests run in Vitest against PostgreSQL in CI (DR-0030).

Supabase's docs encourage automated database tests, written with pgTAP.

Example: a pull request adds a `habits` table and forgets to enable row security. A request for user A could then read user B's habits.

## Decision

Roles:

- The owner role owns every table. The database maintenance service connects as the owner role for the dumps and the migrations (DR-0054).
- The server never receives the owner login.
- Row-level security is not forced, so the owner role reads every row.
- The app role does not own any table and cannot bypass row-level security. The server connects as the app role.
- The auth role bypasses row-level security and owns no table. Better Auth connects as the auth role. The auth role has privileges only on Better Auth's four tables.
- Every table, Better Auth's tables included, has row-level security.
- At startup, the server checks that its database user is the app role. When the database user is a different role, the server refuses to start.
- At startup, the server also refuses to start when its database user is a superuser or can bypass row-level security.

Tests, in the server's boundary test job:

- A test fails when a table with a user ID column does not have row-level security enabled.
- A test fails when the app role owns a table or can bypass row-level security.
- A test fails when the auth role has a privilege on any table other than Better Auth's tables.
- A test for each user-owned table signs in as user A and checks that user B's rows cannot be read, changed, or deleted.

Example: the pull request that adds `habits` without row security fails the row-level security test, and the failure shows `habits`. In another case, the server is set up to connect as the owner role. The server stops at startup with an error that shows the expected role.

## Alternatives Considered

Forcing row-level security, with roles that bypass row-level security for migrations and dumps, rejected:

- Migrations and dumps would need a role that bypasses row-level security, because a forced owner sees only the rows that the policies allow.
- The startup check covers the same mistake: a server connected as the owner.

The server connects as the owner role for the migrations and the dumps, and as the app role for requests, rejected:

- An attacker who took over the server could change table structure, turn off row-level security, and delete the backups.

No row-level security on Better Auth's tables, read by the app role, rejected:

- Every other table has row-level security. Better Auth's four tables would be exceptions in the integrity test.
- Better Auth reads its tables before a user is signed in, so a policy filtered by the request's user returns no rows. A separate role keeps row-level security on every table.

pgTAP tests, rejected:

- A PostgreSQL extension and a second test runner would be added.
- Vitest boundary tests check the same facts in the existing CI job.

## Rationale

- PostgreSQL applies the policies to the app role on every query.
- The owner role changes table structure, creates policies, and dumps every row.
- The tests catch a table without row security, an app role that skips the policies, and a policy that lets one user reach another user's rows.
- The startup check catches a server connected as the wrong role.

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

- Superusers and roles with the attribute to bypass row security always bypass row security.

  > Superusers and roles with the BYPASSRLS attribute always bypass the row security system when accessing a table.

- Only the owner enables row security and adds policies.

  > Enabling and disabling row security, as well as adding policies to a table, is always the privilege of the table owner only.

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
