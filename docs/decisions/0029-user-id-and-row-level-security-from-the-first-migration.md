# DR-0029: User ID and Row-Level Security from the First Migration

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

Run My Day is offered as local hosting, self-hosting, and a paid hosted version that serves many users on one server. Row-level security (RLS) is a PostgreSQL feature in which a policy on a table limits which rows a query can see or change. How does the server keep each user's data apart?

## Considered Options

- A user ID column on every user-owned table, and RLS, from the first migration
- A user ID column on every table, filtered in application code only
- Single-user shortcuts now, and a migration to many users later

## Decision Outcome

Chosen option: "A user ID column on every user-owned table, and RLS, from the first migration", because the database then filters every query of the app role to the request's user, even a query with no user ID filter.

### Consequences

- Good, because RLS matches the principle that the database enforces data integrity.
- Good, because push channels, outbox entries, activity log rows, and metric entries carry the user ID too.
- Good, because the self-hosted version runs the same multi-user code with one account, and no code path checks for a single-user mode.
- Bad, because table owners bypass RLS unless RLS is forced, so the server's queries for user data run as an app role that does not own the tables (DR-0062).
- Bad, because Better Auth's own queries run as an auth role that RLS does not filter (DR-0072).
- Bad, because each request must set the current user ID for its queries, which adds work to every query.
- Bad, because local hosting and self-hosting require sign-in with Better Auth, as the hosted version does. Tailscale limits which devices reach the server, and sign-in limits who uses those devices.

## Pros and Cons of the Options

### A user ID column on every user-owned table, and RLS, from the first migration

- Good, because putting the tenant ID in every table is the advised design for multi-tenancy.
- Good, because policies restrict rows per user for normal queries and for changes.

### A user ID column on every table, filtered in application code only

- Bad, because one missing user ID filter in one query exposes another user's rows.

### Single-user shortcuts now, and a migration to many users later

- Bad, because every table, query, and test would change later.

## Assumptions

None.

## Sources

### [PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

Retrieved 2026-11-27.

- Row security policies restrict rows per user for queries and changes.

  > tables can have _row security policies_ that restrict, on a per-user basis, which rows can be returned by normal queries or inserted, updated, or deleted by data modification commands.

- Table owners bypass RLS unless forced.

  > Table owners normally bypass row security as well, though a table owner can choose to be subject to row security with ALTER TABLE ... FORCE ROW LEVEL SECURITY.

### [Row Level Security for Tenants in Postgres - Crunchy Data](https://www.crunchydata.com/blog/row-level-security-for-tenants-in-postgres)

Retrieved 2026-11-27.

- The tenant ID should be in every table.

  > Keep in mind that when designing your app for multi-tenancy, ideally you have that ord_id in every table.

- Queries in a request are filtered by the current tenant ID.

  > any queries executed within the request will automatically be filtered based on the current tenant ID …
