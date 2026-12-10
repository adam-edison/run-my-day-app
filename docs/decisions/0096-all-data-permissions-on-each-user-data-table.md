# DR-0096: All Data Permissions on Each User Data Table

**Status:** Accepted  
**Date:** 2026-12-08

## Context and Problem Statement

The server reads and changes user data as an app role that owns no table, and PostgreSQL allows that role nothing on a table until a permission is granted (DR-0062). Row-level security separately limits which rows the role can reach (DR-0029). Which permissions does the app role get on a table of user data?

## Considered Options

- Read, add, change, and delete when the table is created
- Each permission when a feature first needs it
- Automatic permissions on every new table

## Decision Outcome

Chosen option: "Read, add, change, and delete when the table is created", because granting one action at a time is more restrictive than user data needs when row-level security already keeps users apart.

A table that is meant to be limited gets only the permissions that it needs, such as a table that the app role only reads.

### Consequences

- Good, because a later feature needs no database change that only adds a permission.
- Good, because row-level security limits all four actions to the signed-in user's own rows.
- Bad, because a server fault could change or delete the user's own data before any feature does that on purpose.
- Bad, because until features use all four, the app role has more than the minimal permissions that OWASP advises.

## Pros and Cons of the Options

### Read, add, change, and delete when the table is created

- Good, because one grant covers every later feature of the table.
- Bad, because it goes beyond OWASP's advice to give an account only the minimal permissions.

### Each permission when a feature first needs it

- Good, because the app role has only the permissions that the application needs.
- Bad, because each new kind of action needs a database change.

### Automatic permissions on every new table

PostgreSQL's default privileges grant the permissions to each table created later.

- Good, because no table needs a grant of its own.
- Bad, because a new sensitive table would be open to the app role by default.

## Assumptions

None.

## Sources

### [Privileges | PostgreSQL](https://www.postgresql.org/docs/current/ddl-priv.html)

Retrieved 2026-12-08.

- A role that does not own a table can use the table only after a grant.

  > For most kinds of objects, the initial state is that only the owner (or a superuser) can do anything with the object. To allow other roles to use it, _privileges_ must be granted.

### [Row Security Policies | PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

Retrieved 2026-12-08.

- Row-level security restricts rows in addition to permissions.

  > In addition to the SQL-standard privilege system available through GRANT, tables can have _row security policies_ that restrict, on a per-user basis, which rows can be returned by normal queries or inserted, updated, or deleted by data modification commands.

### [ALTER DEFAULT PRIVILEGES | PostgreSQL](https://www.postgresql.org/docs/current/sql-alterdefaultprivileges.html)

Retrieved 2026-12-08.

- Default privileges apply to objects that are created later.

  > `ALTER DEFAULT PRIVILEGES` allows you to set the privileges that will be applied to objects created in the future. (It does not affect privileges assigned to already-existing objects.)

### [Database Security Cheat Sheet | OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html)

Retrieved 2026-12-08.

- OWASP advises minimal permissions for database accounts.

  > the accounts should only have the minimal permissions required for the application to function
