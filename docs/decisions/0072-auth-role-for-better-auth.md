# DR-0072: Auth Role for Better Auth

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Every table has row-level security, and the server's app role cannot bypass it (DR-0062). Better Auth reads its tables before a user signs in, so a policy filtered by the request's user returns no rows. Which role does Better Auth use for its tables?

## Considered Options

- An auth role that bypasses row-level security
- The app role, with no row-level security on Better Auth's tables

## Decision Outcome

Chosen option: "An auth role that bypasses row-level security", because every table then keeps row-level security.

### Consequences

- Bad, because anyone with the auth role's login can read every user's sign-in data.

## Pros and Cons of the Options

### An auth role that bypasses row-level security

- Good, because Better Auth has no documented support for row-level security on its tables.
- Good, because Supabase also keeps its auth tables apart, read by a privileged role of its auth server.

### The app role, with no row-level security on Better Auth's tables

- Bad, because Better Auth's tables would be the only tables without row-level security, as exceptions in the integrity test.

## Assumptions

- Better Auth's Drizzle adapter accepts its own database connection, separate from the server's connection. Not checked in official sources as of 2026-12-01.
- Supabase keeps its auth tables in a separate schema, read by a privileged role of its auth server. Not checked in official sources as of 2026-12-01.

## Sources

### [Supabase Realtime + RLS support (better-auth issue #1839)](https://github.com/better-auth/better-auth/issues/1839)

Retrieved 2026-12-01.

- Better Auth has no documented support for row-level security on its tables. The issue was closed as not planned. Read from a search summary, not word for word.
