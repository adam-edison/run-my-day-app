# DR-0035: Express 5 with awilix for the HTTP Server

**Status:** Accepted  
**Date:** 2026-11-28

## Context

Sync runs on a Node.js server through oRPC. Requests use oRPC over HTTP. Push uses server-sent events (SSE) through oRPC streaming. The server also serves the web build.

oRPC handles routing, input validation, and errors for its procedures. The HTTP framework carries the oRPC handler, serves the web build, applies rate limiting, and logs requests.

Two things belong to a single request:

- The signed-in user, read from the Better Auth session.
- The database transaction that sets the current user for PostgreSQL row-level security. Every repository call in the request uses that transaction.

Config, the connection pool, and the Google client are shared by all requests.

Express facts:

- Express 5 passes a rejected promise in a route handler to the error handler.
- oRPC mounts on Express as middleware through its Node HTTP adapter.
- Express body-parsing middleware can parse a body before oRPC reads it.
- oRPC's docs advise registering body-parsing middleware after the oRPC middleware, or only on routes that don't use oRPC.

awilix facts:

- awilix is a dependency injection container for Node.js, written in TypeScript.
- A scoped registration is reused within one scope.
- A singleton registration is always reused.
- awilix's docs show one scope per request.

Example: a request to tick off the "Stretch" step arrives. Middleware creates a scope and registers the user and the transaction in it. The task service resolved from that scope writes through the transaction, and row-level security limits the write to that user's rows.

## Decision

- The server uses Express 5 as its HTTP framework.
- The oRPC handler mounts as Express middleware.
- Body-parsing middleware is registered only on routes outside oRPC.
- awilix builds every service.
- Config, the connection pool, and the Google client are singletons.
- Each request gets an awilix scope. The scope has the signed-in user and the request's database transaction.
- Repositories and services that use the transaction are scoped to the request.
- Tests replace repositories with fakes by registering them on the same container.

Example: a test for ticking off the "Stretch" step registers a fake task repository on the same container. The task service in the test writes to the fake repository.

## Alternatives Considered

Fastify 5, rejected:

- oRPC request bodies skip Fastify's body size limit.
- Fastify has no class-based dependency injection. awilix would still be needed.
- Fastify's speed advantage does not matter for a small app.

Hono, rejected:

- Hono was not designed for Node.js at first. It runs on Node.js through an adapter.

Singletons with a request context in `AsyncLocalStorage`, as kivaro does, rejected:

- Each repository would read the user and the transaction from a global request context, not from its constructor.
- Dependency injection literature classes this as the Ambient Context anti-pattern: it hides dependencies and makes testing harder.

Hand wiring with no container, rejected:

- A function that creates every class by hand grows with each feature.
- Per-request repositories would need their own wiring code.

## Rationale

- The request's user and transaction fit awilix's per-request scope.
- Express 5 forwards rejected promises to the error handler.
- oRPC documents an Express adapter.

## Consequences

- Services that use the transaction are built again for each request.
- Rate limiting needs an Express middleware.
- Express serves the web build.
- Pino logging uses an Express middleware.

## Assumptions

None.

## Sources

### [Dependency Injection Principles, Practices, and Patterns, chapter 5 (Manning)](https://livebook.manning.com/book/dependency-injection-principles-practices-patterns/chapter-5)

Retrieved 2026-12-01.

- The book lists Ambient Context as a dependency injection anti-pattern, next to Control Freak and Service Locator. Read from a search summary, not word for word.

### [Some thoughts on anti-patterns (Mark Seemann)](https://blog.ploeh.dk/2019/01/21/some-thoughts-on-anti-patterns/)

Retrieved 2026-12-01.

- The author moved Ambient Context from the patterns to the anti-patterns. Read from a search summary, not word for word.

### [Introducing Express v5: A New Era for the Node.js Framework](https://expressjs.com/en/blog/2024-10-15-v5-release)

Retrieved 2026-11-28.

- Express 5 passes a rejected promise in a route handler to the error handler.

  > the router will now catch the rejected promise and treat that as calling `next(err)`.

### [Express.js Adapter | oRPC](https://orpc.dev/docs/adapters/express)

Retrieved 2026-11-28.

- oRPC runs on Express through its Node HTTP adapter.

  > oRPC integrates with it through the Node HTTP Adapter.

- Body parsing goes after oRPC or on other routes.

  > To avoid these issues, register any body-parsing middleware **after** your oRPC middleware …
  >
  > or only on routes that don't use oRPC.

### [awilix | GitHub](https://github.com/jeffijoe/awilix)

Retrieved 2026-11-28.

- awilix is a dependency injection container written in TypeScript.

  > Extremely powerful, performant, & battle-tested **Dependency Injection** (DI) container for JavaScript/Node, written in TypeScript

- A scoped registration is reused within one scope.

  > `Lifetime.SCOPED`: The registration is scoped to the container - that means that the resolved value will be reused when resolved from the same scope (or a child scope).

- The docs show one scope per request, with the current user.

  > req.scope = container.createScope()
  >
  > currentUser: asValue(req.user),

- Singletons are always reused.

  > `Lifetime.SINGLETON`: The registration is always reused no matter what

### [Fastify adapter | oRPC](https://orpc.dev/docs/adapters/fastify)

Retrieved 2026-11-27.

- Fastify's body size limit does not cover the bodies that oRPC handles.

  > bodies it receives skip Fastify's bodyLimit …

### [Node.js | Hono](https://hono.dev/docs/getting-started/nodejs)

Retrieved 2026-11-28.

- Hono was not designed for Node.js at first.

  > Hono was not designed for Node.js at first, but with a Node.js Adapter, it can run on Node.js as well.
