# DR-0066: Settings File for Self-Hosted Secrets

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

A self-hosted server needs secrets, such as the database passwords. In development, the secrets come from the project's Doppler workspace (DR-0079). Where does a self-hosted server get its secrets?

## Considered Options

- A plain settings file by default
- Doppler only

## Decision Outcome

Chosen option: "A plain settings file by default", because a settings file needs no account.

### Consequences

- Good, because a user with their own Doppler project can supply the secrets from Doppler in place of the settings file.
- Bad, because a settings file stores secret values on disk on the user's machine.

## Pros and Cons of the Options

### A plain settings file by default

- Good, because a user who clones the public repository can run a server with no outside service.

### Doppler only

- Bad, because a user who clones the public repository has no access to the project's Doppler workspace, so each user would need a Doppler account.

## Assumptions

None.

## Sources

None.
