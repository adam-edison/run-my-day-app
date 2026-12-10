# DR-0086: oRPC RPC over HTTP for Requests

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Clients send requests to the server, such as outbox entries. The server uses oRPC, which supports RPC over HTTP, OpenAPI REST, and RPC over WebSocket. Which transport carries client requests?

## Considered Options

- oRPC's RPC protocol over HTTP
- oRPC over a WebSocket
- OpenAPI REST

## Decision Outcome

Chosen option: "oRPC's RPC protocol over HTTP", because an outbox entry is a request with a response, and HTTP returns the response as the acknowledgment.

### Consequences

- Good, because push also uses HTTP, through server-sent events (DR-0018).

## Pros and Cons of the Options

### oRPC's RPC protocol over HTTP

- Good, because RPC is oRPC's default protocol between its own clients and servers.

### oRPC over a WebSocket

- Bad, because every request would depend on the socket being open.

### OpenAPI REST

- Good, because the same router can serve it later.
- Bad, because no client needs it.

## Assumptions

None.

## Sources

### [RPC - oRPC](https://orpc.dev/docs/rpc)

Retrieved 2026-11-27.

- oRPC's RPC protocol runs over HTTP and over WebSocket.

  > RPC is oRPC's default protocol between its own clients and servers. It works over HTTP, WebSocket, and message ports.

### [Adapters - oRPC](https://orpc.dev/docs/adapters)

Retrieved 2026-11-27.

- oRPC serves RPC and OpenAPI over HTTP, and RPC only over WebSocket.

  > HTTP adapters serve both RPC and OpenAPI; WebSocket and Message Port adapters serve RPC only.

### [OpenAPI - oRPC](https://orpc.dev/docs/openapi)

Retrieved 2026-11-27.

- oRPC supports OpenAPI REST, and the same router can serve it later.

  > The same router can serve the RPC protocol for oRPC clients and a REST API for everyone else.
