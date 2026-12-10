# DR-0081: Varlock Checks the Variables That Doppler Passes

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Doppler passes the development secrets to the app as environment variables when the app starts (DR-0079). Varlock checks environment variables against a committed schema. How does Varlock get the secret values from Doppler?

## Considered Options

- Varlock checks the environment variables that Doppler passes into the process
- The Varlock Doppler plugin

## Decision Outcome

Chosen option: "Varlock checks the environment variables that Doppler passes into the process", because the Doppler CLI then keeps working offline from its encrypted snapshot.

### Consequences

- Good, because one schema defines every variable once, with its type and whether it is secret.
- Good, because the server runs its own Varlock check against the schema when it starts, with or without Doppler. Without Doppler, as in self-hosting, it is the only Varlock check.
- Good, because a self-hosted server with a missing required secret reports the missing setting and does not start.
- Good, because the schema is in the repository root, and the server reads only the settings that the schema marks for the server.

## Pros and Cons of the Options

### Varlock checks the environment variables that Doppler passes into the process

- Good, because Varlock checks environment variables passed into the process against a schema.

### The Varlock Doppler plugin

- Bad, because it has no documented fallback when Doppler cannot be reached.

## Assumptions

None.

## Sources

### [Environments | varlock](https://varlock.dev/guides/environments/)

Retrieved 2026-11-27.

- Varlock checks environment variables passed into the process against a schema.

  > `varlock` will always treat environment variables passed into the process with the most precedence.
  >
  > you could rely entirely on process overrides to inject all config values, but still benefit from having a clear schema with validation applied to them.

### [Doppler Plugin | varlock](https://varlock.dev/plugins/doppler/)

Retrieved 2026-11-27.

- The Varlock Doppler plugin has no documented fallback when Doppler cannot be reached. Its docs describe only a cache that keeps values for a set duration.

  > cache resolved values for the specified duration …
