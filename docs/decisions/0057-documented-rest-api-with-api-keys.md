# DR-0057: Documented REST API with API Keys

**Status:** Accepted  
**Date:** 2026-11-30

## Context

The server's API is built with oRPC (DR-0036), with Zod schemas (DR-0037). Better Auth handles sign-in and sessions (DR-0029).

The product vision states that AI agents use Run My Day from the outside, with the same powers the user has. Scripts and AI tools need an API that they can call over HTTP, with documentation.

oRPC facts:

- `OpenAPIHandler` exposes oRPC procedures as HTTP endpoints for OpenAPI clients.
- `OpenAPIGenerator` turns a router into an OpenAPI document.

Better Auth's API key plugin:

- Users create and manage API keys.
- Each key can have permissions.
- Each key can have an expiration time.
- The plugin has built-in rate limiting for each key.

Example: a user wants a script that lists open tasks each morning. The script cannot sign in through the app's sign-in screen.

## Decision

- The server publishes a REST API from the same oRPC procedures that the app calls, through `OpenAPIHandler`.
- Each procedure in the REST API has a REST path and method, such as `GET /tasks`.
- `OpenAPIGenerator` builds the OpenAPI document from the Zod schemas.
- The server serves the API documentation pages from the OpenAPI document.
- REST API clients sign in with API keys from Better Auth's API key plugin.
- In settings, a user creates a key with a name, a permission of read or read and write, and an optional expiration time.
- The key is shown once, when it is created.
- The user can revoke a key at any time.
- Each key has a rate limit.

Example: you create the key "Morning script, read only", expiring in 90 days. Your script calls `GET /tasks?status=open` with the key and gets back JSON. A `POST /tasks` with the same key is refused.

## Alternatives Considered

A second API, written apart from the oRPC procedures, rejected:

- Every rule and schema would exist twice.

OAuth for API clients, deferred:

- OAuth needs an authorization server, a consent screen, and app registration.
- OAuth serves apps that other people build. API keys serve the user's own scripts and AI tools.

No public API, rejected:

- Scripts and AI tools could not reach the data.

## Rationale

- One set of procedures and Zod schemas serves the app and the REST API.
- The OpenAPI document is generated from the schemas, so the documentation matches the code.
- API keys are a Better Auth plugin, with permissions, expiration, and rate limits.

## Consequences

- Each procedure needs a REST path and method.
- A leaked API key gives its permissions until the key expires or is revoked.
- OAuth is added only if other people build apps on the API.

## Assumptions

None.

## Sources

### [OpenAPI Handler | oRPC](https://orpc.dev/docs/openapi/openapi-handler)

Retrieved 2026-11-30.

- `OpenAPIHandler` exposes oRPC procedures as HTTP endpoints.

  > Use OpenAPIHandler to expose oRPC procedures as HTTP endpoints for OpenAPI Link and other OpenAPI-compliant clients.

### [OpenAPI Specification | oRPC](https://orpc.dev/docs/openapi/openapi-specification)

Retrieved 2026-11-30.

- `OpenAPIGenerator` builds an OpenAPI document from a router.

  > OpenAPIGenerator turns a contract or a router into an OpenAPI document.

### [API Key | Better Auth](https://www.better-auth.com/docs/plugins/api-key)

Retrieved 2026-11-30.

- Users create and manage API keys.

  > The API Key plugin allows you to create and manage API keys for your application.

- Each key can have permissions.

  > Permissions of the Api Key.

- Each key can expire.

  > Custom expiration times, remaining count, and refill systems

- Each key can be rate limited.

  > Built-in rate limiting
