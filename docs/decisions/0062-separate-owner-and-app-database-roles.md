# DR-0062: Separate Owner and App Database Roles

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-05

## Context and Problem Statement

Every user-owned table has row-level security from the first migration, so that the database enforces data integrity (DR-0029). Table owners and roles that bypass row security skip the policies. How do the server's queries stay subject to row-level security?

## Considered Options

- Separate owner and app roles
- Forced row-level security on the owner's tables

## Decision Outcome

Chosen option: "Separate owner and app roles", because PostgreSQL applies the policies to a role that does not own the table and cannot bypass row security.

### Consequences

- Good, because the owner role can change table structure, create policies, and dump every row, since row-level security is not forced.
- Bad, because anyone with the owner role's login can read every row.

## Pros and Cons of the Options

### Separate owner and app roles

- Good, because only the owner of a table can enable row security and add policies.

### Forced row-level security on the owner's tables

- Bad, because migrations and dumps would need a role that bypasses row-level security, since a forced owner sees only the rows that the policies allow.
- Bad, because pg_dump fails when its role cannot bypass row security.
- Bad, because the server's startup check already catches the mistake that forcing guards against: a server connected as the owner.

## Assumptions

None.

## Sources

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
