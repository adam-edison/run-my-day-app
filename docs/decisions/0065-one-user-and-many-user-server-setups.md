# DR-0065: One-User and Many-User Server Setups

**Status:** Accepted  
**Date:** 2026-12-04

## Context

- Self-hosting is free, and the hosted version is paid (DR-0049).
- A self-hoster can run the server on one machine for one user (DR-0024).
- Running a server for many people takes ongoing work to stay secure.
- The threat model plans protections for a server with many users: email confirmation with Resend, limit counts in Redis on Upstash, a Cloudflare Turnstile check on sign-up, and a refused sign-up when the leaked-password check fails.
- Each of these protections needs an outside account or service.

Example: a self-hoster installs Run My Day on a Mac mini for their own use. No one else signs up.

## Decision

- One setting chooses the server setup: one user, or many users.
- The setting decides the other limits and protections. Each one does not need its own setting.
- The one-user setup has no email confirmation, no Turnstile check, and no Redis. Limit counts stay in the server's memory.
- In the one-user setup, a sign-up still succeeds when the leaked-password check fails.
- The one-user setup has looser sign-up and rate limits.
- The many-user setup has every protection, with strict sign-up and rate limits. The hosted version uses this setup.

Example: the self-hoster on the Mac mini chooses the one-user setup and signs up with no Resend, Upstash, or Cloudflare account. The hosted version uses the many-user setup and refuses a sign-up that has not passed the Turnstile check.

## Alternatives Considered

The same protections for every server, rejected:

- One user on one machine would need three outside accounts before the first sign-up.

## Rationale

- Self-hosting for one user stays easy to set up.
- A server for many users stays strict, because keeping such a server secure is hard.

## Consequences

- A self-hoster who opens the server to other people must switch to the many-user setup and set up each outside service.

## Assumptions

None.

## Sources

None.
