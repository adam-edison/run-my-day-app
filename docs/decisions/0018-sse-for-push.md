# DR-0018: SSE for Push

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

The server pushes notices to open clients, such as a change from another device or a takeover of the run. A notice from the server must reach an open client within 2 seconds. How does the server push notices to open clients?

## Considered Options

- Server-sent events through oRPC streaming
- WebSocket
- Polling

## Decision Outcome

Chosen option: "Server-sent events through oRPC streaming", because push only goes from the server to the client, and SSE is one-way, from the server to the client.

### Consequences

- Good, because requests and push both use HTTP.
- Good, because oRPC documents streaming in Expo on Android and iOS through expo/fetch.
- Good, because after each reconnect the client fetches every change since its last sync, so changes made while a proxy cut the stream still arrive.
- Bad, because Expo SDK 56 or later is needed for streaming without extra setup.
- Bad, because a suspended app receives no push. During a run with the phone locked, the app stays awake only if background audio (iOS) or a foreground service (Android) keeps it running, which is tested in an early phone trial.

## Pros and Cons of the Options

### Server-sent events through oRPC streaming

- Good, because oRPC supports streaming over HTTP as server-sent events.

### WebSocket

- Bad, because it is two-way, and only the server pushes.
- Bad, because it adds a second kind of connection beside HTTP.
- Bad, because some proxies block it.

### Polling

- Bad, because a check every 2 seconds sends many requests when nothing has changed.

## Assumptions

None.

## Sources

### [AsyncIteratorObject (SSE) - oRPC](https://orpc.dev/docs/async-iterator-object)

Retrieved 2026-11-27.

- oRPC supports streaming over HTTP as server-sent events.

  > AsyncIteratorObject (SSE)
  >
  > Stream realtime typesafe data from oRPC procedures with async generators, event validation, resume support, and cleanup on disconnect.

### [Expo Adapter - oRPC](https://orpc.dev/docs/adapters/expo)

Retrieved 2026-11-27.

- oRPC documents streaming in Expo on Android and iOS through expo/fetch.

  > expo/fetch is native-backed and streams properly. From SDK 56 it replaces the global fetch on Android and iOS, so there is nothing to wire up.

- Expo SDK 56 or later is needed for streaming without extra setup.

  > Use SDK 56 or later to get everything working out of the box. SDK 53 to 55 work too, but you must pass expo/fetch to the link yourself, …

### [EventSource - Web APIs | MDN](https://developer.mozilla.org/en-US/docs/Web/API/EventSource)

Retrieved 2026-11-27.

- SSE push is one-way, which fits push that only goes from the server.

  > server-sent events are unidirectional; that is, data messages are delivered in one direction, from the server to the client …

### [HTML Standard - Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)

Retrieved 2026-11-27.

- SSE pushes data over HTTP.

  > push data to web pages over HTTP or using dedicated server-push protocols, …

- Some proxies cut long-lived connections, and the stream reconnects.

  > Legacy proxy servers are known to, in certain cases, drop HTTP connections after a short timeout.
  >
  > Clients will reconnect if the connection is closed; …

### [RFC 6455: The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455)

Retrieved 2026-11-27.

- WebSocket is two-way.

  > The WebSocket Protocol enables two-way communication between a client running untrusted code in a controlled environment …

### [SockJS Fallback - Spring Framework reference](https://docs.spring.io/spring-framework/reference/web/websocket/fallback.html)

Retrieved 2026-11-27.

- Some proxies block WebSocket.

  > Over the public Internet, restrictive proxies outside your control may preclude WebSocket interactions, either because they are not configured to pass on the `Upgrade` header or because they close long-lived connections that appear to be idle.

### [Configuring background execution modes - Apple Developer Documentation](https://developer.apple.com/documentation/xcode/configuring-background-execution-modes)

Retrieved 2026-11-27.

- An iOS app in the background is suspended unless a background mode such as audio keeps it running.

  > Typically, an app is in a suspended state when it’s in the background. However, there are a limited number of background execution modes your app can support that enable it to run when in the background, such as playing audio, receiving location updates, or processing scheduled tasks.

### [Foreground services overview - Android Developers](https://developer.android.com/develop/background-work/services/fgs)

Retrieved 2026-11-27.

- On Android, a foreground service keeps work running while the user is not using the app.

  > Only use a foreground service when your app needs to perform a task that is noticeable by the user, even when they're not directly interacting with the app.
