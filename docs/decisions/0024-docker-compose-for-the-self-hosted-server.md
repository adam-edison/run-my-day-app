# DR-0024: Docker Compose for the Self-Hosted Server

**Status:** Accepted  
**Date:** 2026-11-28

## Context

One person can host Run My Day themselves. The Express server and the PostgreSQL database must run somewhere for that person.

* The repository is public. Anyone can run their own copy.
* In development, each worktree runs its own Postgres container through Docker Compose.
* In development, secrets come from Doppler and Varlock checks them.
* The server needs a public HTTPS address for Google's push notifications.
* The server sends web push at each block start when the web tab is closed.
* The server must run all day.
* Run My Day is offered as local hosting, self-hosting, and a paid hosted version.

Example: a Mac mini at home runs the server. The server sends the phone's 7:00 "Morning" alert.

## Decision

* Local hosting and self-hosting both run with Docker Compose.
* One Compose setup runs on the user's own computer, an always-on home machine, or a rented server (a VPS).
* The Compose setup starts two containers: the server and the official PostgreSQL 18 image.
* The database files live in a Docker volume.
* Compose starts the server only after Postgres reports ready.
* Secrets come from a plain environment file by default.
* A user with their own Doppler project can supply the secrets from Doppler in place of the environment file.
* Varlock checks the variables in both cases.
* Each release publishes a server image to GitHub Container Registry.
* The Compose setup uses the published image by default. A user can build the image from source in its place.

Example: the self-hoster starts Docker Compose on the Mac mini. Postgres reports ready, then the server starts and sends the 7:00 "Morning" alert.

## Alternatives Considered

Doppler only, rejected:

* A user who clones the public repository has no access to the project's Doppler workspace. Each user would need a Doppler account.

Plain Node.js process with Postgres installed on the machine, rejected:

* Each self-hoster installs and upgrades Postgres by hand.
* It differs from the Docker Compose setup used in development.

## Rationale

* The same Docker Compose setup already runs Postgres in development.
* The official image needs only one required variable, a password.
* One Compose setup serves a laptop, a home machine, and a VPS.
* An environment file needs no account.

## Consequences

* A home machine has no public address. A tunnel is needed for Google push.
* Alerts and calendar reads stop when the machine sleeps or loses power.
* Postgres 18 images store data in a versioned folder. The volume path must match the major version.
* An environment file stores secret values on disk on the user's machine.
* GitHub Container Registry storage and bandwidth are currently free. GitHub promises at least one month's notice before any change.
* GitHub's Container registry page states that public images can be accessed anonymously. The same page also states that an access token is needed to install public packages.

## Sources

### [GitHub Packages billing](https://docs.github.com/en/billing/concepts/product-billing/github-packages)

Retrieved 2026-11-28.

- Fact: GitHub Container Registry storage and bandwidth are currently free.
  > "GitHub Packages usage is **free** for **public packages**."
  > "Container image storage and bandwidth for the Container registry is currently free."
- Fact: GitHub promises at least one month's notice before any change.
  > "If you use Container registry, you'll be informed at least one month in advance of any change to this policy."

### [Working with the Container registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)

Retrieved 2026-11-28.

- Fact: Public images can be accessed anonymously.
  > "You can also access public container images anonymously."
- Fact: The same page states that an access token is needed to install public packages.
  > "You need an access token to publish, install, and delete private, internal, and public packages."

### [Control startup order | Docker Docs](https://docs.docker.com/compose/how-tos/startup-order/)

Retrieved 2026-11-27.

- Fact: Compose waits for a health check to pass before it starts a service that depends on it.
  > "Compose waits for healthchecks to pass on dependencies marked with `service_healthy`."

### [postgres - Official Image | Docker Hub](https://hub.docker.com/_/postgres)

Retrieved 2026-11-27.

- Fact: The image requires a password variable.
  > "This environment variable is required for you to use the PostgreSQL image."
- Fact: Postgres 18 images use a versioned data folder.
  > "For 18 it is `/var/lib/postgresql/18/docker`."
