# DR-0069: Pinned Versions and Manual Self-Hosted Updates

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Each release publishes a server image with one SemVer version (DR-0090). A self-hoster reads the release notes of an update with breaking changes before installing it. How does a new version reach a self-hosted server?

## Considered Options

- A pinned version, updated by hand
- Automatic updates with Watchtower

## Decision Outcome

Chosen option: "A pinned version, updated by hand", because the version then changes only when the self-hoster changes it.

### Consequences

- Bad, because self-hosters must update by hand, and read the release notes for each update.

## Pros and Cons of the Options

### A pinned version, updated by hand

- Good, because Immich updates the same way: the user reads the release notes, then pulls and starts the new image with Docker Compose.

### Automatic updates with Watchtower

- Bad, because Watchtower was archived on December 17, 2025, and is no longer maintained.
- Bad, because an update with breaking changes could arrive before the self-hoster reads its release notes.

## Assumptions

None.

## Sources

### [Upgrading | Immich](https://docs.immich.app/install/upgrading)

Retrieved 2026-11-30.

- Immich updates with Docker Compose pull and up.

  > docker compose pull && docker compose up -d

- Users read the release notes before an update.

  > you should read the release notes and account for any breaking changes noted

### [containrrr/watchtower | GitHub](https://github.com/containrrr/watchtower)

Retrieved 2026-11-30.

- Watchtower is archived and no longer maintained.

  > This repository was archived by the owner on Dec 17, 2025. It is now read-only.
