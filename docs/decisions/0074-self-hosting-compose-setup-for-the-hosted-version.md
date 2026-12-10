# DR-0074: Self-Hosting Compose Setup for the Hosted Version

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Self-hosting runs the server and PostgreSQL 18 with Docker Compose (DR-0024), and one code path serves every hosting option (DR-0029). The hosted version also keeps long-lived SSE connections open (DR-0018). What runs the hosted server and database?

## Considered Options

- The self-hosting Compose setup on a virtual machine
- A platform service with managed PostgreSQL
- Managed PostgreSQL, with the server in the Compose setup

## Decision Outcome

Chosen option: "The self-hosting Compose setup on a virtual machine", because the hosted version and self-hosting then have one setup to test.

### Consequences

- Bad, because the operator runs PostgreSQL: version updates, disk space, and restores, through the guided scripts (DR-0055).
- Bad, because the operator keeps the age private key for the dumps.
- Bad, because changes since the last dump can be lost.

## Pros and Cons of the Options

### The self-hosting Compose setup on a virtual machine

- Good, because PostgreSQL runs in the same container image as in self-hosting.

### A platform service with managed PostgreSQL

- Bad, because the hosted version would run differently from self-hosting, with two setups to test.
- Bad, because the in-memory rate limit (DR-0040) needs one server process.

### Managed PostgreSQL, with the server in the Compose setup

- Good, because DigitalOcean's managed PostgreSQL supports PostgreSQL 18.
- Good, because point-in-time recovery for 7 days would keep every change, where dumps lose changes since the last dump. This option is considered again when hosted users grow.
- Bad, because the Compose setup and the dump job would differ from self-hosting.
- Bad, because DigitalOcean's managed PostgreSQL adds $15.15 per month at the smallest size.
- Bad, because DigitalOcean's managed PostgreSQL does not give users the `superuser` role.

## Assumptions

None.

## Sources

### [PostgreSQL limits | DigitalOcean](https://docs.digitalocean.com/products/databases/postgresql/details/limits/)

Retrieved 2026-11-30.

- Managed PostgreSQL supports version 18.

  > Standard Edition supports PostgreSQL v15, v16, v17, and v18 for new clusters.

- Point-in-time recovery covers 7 days.

  > Point-in-time-recovery (PITR) is limited to the last 7 days.

- Users cannot get the `superuser` role.

  > To maintain cluster stability, users cannot access the `superuser` role.
