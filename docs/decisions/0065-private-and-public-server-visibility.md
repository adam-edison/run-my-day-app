# DR-0065: Private and Public Server Visibility

**Status:** Accepted  
**Date:** 2026-12-04  
**Revised:** 2026-12-05

## Context

- Self-hosting is free, and the hosted version is paid (DR-0049).
- Running a server that anyone on the internet can reach takes ongoing work to stay secure.
- The threat model plans protections for such a server: email confirmation with Resend, limit counts in Redis on Upstash, a Cloudflare Turnstile check on sign-up, and a refused sign-up when the leaked-password check fails.
- Each of these protections needs an outside account or service.
- The attacks that a server faces depend on who can reach the server, not on how many people use the server.
- A person who runs a cloud server only for themselves faces the same attackers on the internet as the hosted version.
- Several people can share one self-hosted server. Each account sees only its own data (DR-0029).
- Tailscale lets the owner of a server share the server with other people's devices, without making the server reachable from the internet.

Example: a self-hoster rents a cloud server only for their own use. Anyone on the internet can reach the server's sign-up page.

## Decision

- One setting chooses the server visibility: private or public.
- A private server can be reached only from devices that the owner approves, such as the server's own computer or the owner's Tailscale network. Devices that the owner shares the server with through Tailscale also count as approved.
- A public server can be reached by anyone on the internet. A cloud server for one person and the hosted version are public servers.
- The visibility decides the other limits and protections. Each protection does not need its own setting.
- A private server has no email confirmation, no Turnstile check, and no Redis. Limit counts stay in the server's memory.
- On a private server, a sign-up still succeeds when the leaked-password check cannot run.
- A private server has looser sign-up and rate limits.
- A public server has every protection, with strict sign-up and rate limits.
- The setting has no default value. The server does not start until a person chooses private or public.

Example: a self-hoster runs Run My Day on a Mac mini at home, and shares the server with a partner's phone through Tailscale. The self-hoster chooses private, and both people sign up with no Resend, Upstash, or Cloudflare account. Another self-hoster rents a cloud server for their own use, chooses public, and sets up each outside service.

## Alternatives Considered

One-user and many-user setups, rejected:

- One person on a cloud server would get the looser protections while anyone on the internet can reach the server.
- A household that shares a private server would need three outside accounts, although no stranger can reach the server.

The same protections for every server, rejected:

- One person on a private server would need three outside accounts before the first sign-up.

A default visibility, rejected:

- A server could run with the looser protections of a private server without anyone choosing them.

## Rationale

- The protections match the attackers who can reach the server.
- A self-hoster answers a question about where the server runs, which is easier to answer than a question about future users.
- Self-hosting on a private server stays easy to set up.
- A server that the internet can reach stays strict, because keeping such a server secure is hard.

## Consequences

- A self-hoster who makes the server reachable from the internet must choose public and set up each outside service.
- A private server still publishes one Google webhook path to the internet through Tailscale Funnel (DR-0025). The rest of the app stays private.

## Assumptions

- The attacks that a server faces depend on who can reach the server, not on how many people use the server. Not found in official sources as of 2026-12-05.

## Sources

### [Share your machines with other users | Tailscale](https://tailscale.com/docs/features/sharing)

Retrieved 2026-12-05.

- Sharing gives another person access to one machine, without access to the rest of the network.

  > Sharing gives the recipient access to only the shared machine in your tailnet, and nothing else.
