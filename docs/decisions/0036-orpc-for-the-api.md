# DR-0036: oRPC for the API

**Status:** Accepted  
**Date:** 2026-11-28

## Context

Sync runs on the Express server. Requests use an RPC protocol over HTTP. Push uses SSE. Each client fetches every change since its last sync after it reconnects.

oRPC facts:

- oRPC combines typed RPC with first-class OpenAPI support.
- The same procedures serve the RPC protocol and OpenAPI endpoints.
- oRPC supports contract-first APIs and typed SSE.
- On reconnect, the client sends the last event ID it received.
- A stream ends when its handler returns.
- EventSource clients do not recognize this end and try to reconnect.

tRPC facts:

- tRPC supports typed SSE.
- oRPC's comparison page lists no contract-first support in tRPC and only partial OpenAPI support.

Example: the laptop loses Wi-Fi for 30 seconds. The Workout block moves during that time. After the reconnect, the laptop must receive the moved Workout block.

## Decision

- The API uses oRPC.
- The push handler keeps running while the client is connected.
- The push stream resumes from the last event ID after a reconnect.

Example: the laptop reconnects after a Wi-Fi drop and sends the last event ID it received. The push stream resumes from that event, and the laptop receives the moved Workout block.

## Alternatives Considered

tRPC, rejected:

- oRPC's comparison page lists no contract-first support in tRPC.
- oRPC's comparison page lists only partial OpenAPI support in tRPC.

ts-rest, rejected:

- ts-rest is no longer maintained. It has no planned releases, bug fixes, or security updates.
- ts-rest defines a contract first.

## Rationale

- oRPC's docs list contract-first support, typed SSE, and first-party OpenAPI.
- Resuming a stream from the last event ID fits the reconnect design, in which each client fetches every change since its last sync.

## Consequences

- An oRPC stream ends when its handler returns. EventSource clients then try to reconnect. A push handler that returns early causes repeated reconnects.

## Assumptions

None.

## Sources

### [ts-rest](https://ts-rest.com/)

Retrieved 2026-11-28.

- ts-rest is no longer maintained.

  > There are no planned releases, bug fixes, security updates, or support.

- ts-rest defines a contract first.

  > Contract-First API

### [Comparison | oRPC](https://orpc.dev/docs/comparison)

Retrieved 2026-11-27.

- oRPC combines typed RPC with OpenAPI.

  > combines typesafe RPC with first-class OpenAPI support.

- The same procedures serve both the RPC protocol and OpenAPI endpoints.

  > serves the same procedures over its RPC protocol and RESTful OpenAPI endpoints.

### [Event Iterator | oRPC](https://orpc.dev/docs/event-iterator)

Retrieved 2026-11-27.

- On reconnect, the client sends the last event ID it received.

  > the last received event ID is sent back to the server in `lastEventId` …

- A stream ends when its handler returns.

  > oRPC marks the stream as completed when the handler returns.

- EventSource clients reconnect after that signal.

  > do not recognize this completion signal and will automatically attempt to reconnect.
