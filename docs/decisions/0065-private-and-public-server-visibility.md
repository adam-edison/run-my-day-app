# DR-0065: Private and Public Server Visibility

**Status:** Accepted  
**Date:** 2026-12-04  
**Revised:** 2026-12-05

## Context and Problem Statement

Each sign-up protection that the threat model plans needs an outside account, such as Resend, Upstash, or Cloudflare. The attackers who can reach a server decide which protections the server needs. How does a server choose its sign-up protections?

## Considered Options

- One setting for the server visibility: private or public
- One setting for a one-user or a many-user setup
- The same protections on every server

## Decision Outcome

Chosen option: "One setting for the server visibility: private or public", because the protections then match the attackers who can reach the server.

### Consequences

- Good, because a self-hoster on a private server signs up with no Resend, Upstash, or Cloudflare account.
- Good, because the self-hoster answers a question about where the server runs, which is easier to answer than a question about future users.
- Good, because one setting decides every protection, so no protection needs its own setting.
- Good, because the setting has no default value, so no server runs with the looser protections of a private server unless a person chooses them.
- Bad, because a self-hoster who makes the server reachable from the internet must choose public and set up each outside service.
- Bad, because a private server still publishes one Google webhook path to the internet through Tailscale Funnel (DR-0025).

## Pros and Cons of the Options

### One setting for the server visibility: private or public

- Good, because a person who runs a cloud server only for themselves gets the same protections as the hosted version, and faces the same attackers.
- Good, because several people can share a private server through Tailscale, and each account sees only its own data (DR-0029).

### One setting for a one-user or a many-user setup

- Bad, because one person on a cloud server would get the looser protections while anyone on the internet can reach the server.
- Bad, because a household that shares a private server would need three outside accounts, although no stranger can reach the server.

### The same protections on every server

- Bad, because one person on a private server would need three outside accounts before the first sign-up.

## Assumptions

- The attacks that a server faces depend on who can reach the server, not on how many people use the server. Not found in official sources as of 2026-12-05.

## Sources

### [Share your machines with other users | Tailscale](https://tailscale.com/docs/features/sharing)

Retrieved 2026-12-05.

- Sharing gives another person access to one machine, without access to the rest of the network.

  > Sharing gives the recipient access to only the shared machine in your tailnet, and nothing else.
