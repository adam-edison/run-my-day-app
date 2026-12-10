# DR-0024: Docker Compose for the Self-Hosted Server

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

The repository is public, so anyone can run their own copy of Run My Day. The Express server and PostgreSQL must run all day on the user's own computer, an always-on home machine, or a rented server. How does a person run the self-hosted server and its database?

## Considered Options

- Docker Compose
- A plain Node.js process, with Postgres installed on the machine

## Decision Outcome

Chosen option: "Docker Compose", because one Compose setup, already used in development, serves a laptop, a home machine, and a rented server.

### Consequences

- Good, because the official PostgreSQL image needs only one required variable, a password.
- Good, because each release can publish the server image to GitHub Container Registry, and a user can build the image from source in its place.
- Bad, because GitHub Container Registry storage and bandwidth are free only for now. GitHub promises at least one month's notice before any change.
- Bad, because GitHub's Container registry page states that public images can be accessed anonymously, and also states that an access token is needed to install public packages.
- Bad, because a home machine has no public address, so Google push reaches the server through Tailscale Funnel (DR-0025).
- Bad, because alerts and calendar reads stop when the machine sleeps or loses power.

## Pros and Cons of the Options

### Docker Compose

- Good, because each worktree already runs its own Postgres container through Docker Compose in development.

### A plain Node.js process, with Postgres installed on the machine

- Bad, because each self-hoster would install and upgrade Postgres by hand.
- Bad, because it would differ from the Docker Compose setup used in development.

## Assumptions

None.

## Sources

### [GitHub Packages billing](https://docs.github.com/en/billing/concepts/product-billing/github-packages)

Retrieved 2026-11-28.

- GitHub Container Registry storage and bandwidth are currently free.

  > GitHub Packages usage is **free** for **public packages**.
  >
  > Container image storage and bandwidth for the Container registry is currently free.

- GitHub promises at least one month's notice before any change.

  > If you use Container registry, you'll be informed at least one month in advance of any change to this policy.

### [Working with the Container registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)

Retrieved 2026-11-28.

- Public images can be accessed anonymously.

  > You can also access public container images anonymously.

- The same page states that an access token is needed to install public packages.

  > You need an access token to publish, install, and delete private, internal, and public packages.

### [postgres - Official Image | Docker Hub](https://hub.docker.com/_/postgres)

Retrieved 2026-11-27.

- The image requires a password variable.

  > This environment variable is required for you to use the PostgreSQL image.
