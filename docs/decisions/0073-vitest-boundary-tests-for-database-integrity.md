# DR-0073: Vitest Boundary Tests for Database Integrity

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

The database enforces data integrity with roles and row-level security (DR-0062). A new table without row security would let a request for one user read another user's rows. How are the database integrity rules tested?

## Considered Options

- Vitest boundary tests
- pgTAP tests

## Decision Outcome

Chosen option: "Vitest boundary tests", because they check the same facts as pgTAP tests, in the existing CI job.

### Consequences

- Good, because the tests catch a table without row security, an app role that skips the policies, and a policy that lets one user reach another user's rows.
- Bad, because each new user-owned table needs a cross-user test.

## Pros and Cons of the Options

### Vitest boundary tests

- Good, because the server's boundary tests already run in Vitest against PostgreSQL in CI (DR-0030).

### pgTAP tests

- Good, because Supabase's docs encourage automated database tests, written with pgTAP.
- Bad, because a PostgreSQL extension and a second test runner would be added.

## Assumptions

None.

## Sources

### [Testing Your Database | Supabase](https://supabase.com/docs/guides/database/testing)

Retrieved 2026-11-30.

- Supabase encourages automated database tests.

  > we encourage you to write automated tests
