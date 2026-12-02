# DR-0040: express-rate-limit with the In-Memory Store

**Status:** Accepted  
**Date:** 2026-11-28

## Context

The server runs on Express 5.

express-rate-limit facts:

- It is rate-limiting middleware for Express.
- It limits repeated requests to public APIs and endpoints such as password reset.
- It has a built-in memory store. Each server instance counts requests on its own.
- It supports external data stores for more than one instance.

Example: a script floods the sync endpoint with outbox uploads. The server must limit the flood.

## Decision

- The server uses express-rate-limit.
- The limit is 120 requests per minute for each signed-in user.
- A request with no signed-in user counts against its client address. The same limit applies.
- The server uses the in-memory store while one server instance runs.
- An external store is added when a second server instance is added.

Client address:

- The server takes the client address from a forwarded header only on a request from the same machine, such as a request from Tailscale Serve.
- Every other request counts against the address of its own connection.
- A client cannot fake its address to get around the limits.

Better Auth limits:

- Better Auth's own rate limit is on in every environment, with the in-memory store.
- Better Auth limits sign-in to 3 tries in 10 seconds from one client address.
- Sign-ups from one client address are limited per hour. Dev allows 1000 sign-ups an hour for device tests. Prd allows 10.

Example: a bug in the app loops on a sync call. After 120 calls in one minute, the server answers each request with a 429 response until the minute ends.

Example: a script on the internet sends sign-up requests with a new faked forwarded address on each try. The server ignores the faked address, because the request does not come from the same machine. In prd, the 11th sign-up in the hour gets a 429 response.

## Alternatives Considered

Rate limits at a proxy or host, rejected:

- Tailscale Funnel has bandwidth limits that cannot be configured. Its docs do not describe request rate limits.
- nginx limits the request rate per key, such as the client IP address, with a built-in module.
- Caddy needs a plugin built into a custom binary for rate limits.
- Cloudflare offers rate limiting rules that match requests by an expression.

## Rationale

- express-rate-limit is middleware for Express, the server's framework.
- One server instance needs no shared store.
- Limits in the app work the same in local hosting, self-hosting, and the hosted version. Tailscale Funnel's docs describe no request rate limits.

## Consequences

- With the in-memory store, each server instance counts requests on its own.
- A second server instance needs an external store.
- A proxy on another machine, such as nginx in its own container, sends requests from an address outside loopback. Signed-out requests through that proxy share one count until the server is set to trust that proxy.

## Assumptions

- Tailscale Serve and Funnel send the client's address in `X-Forwarded-For`. Not found in official sources as of 2026-12-01.

## Sources

### [Tailscale Funnel](https://tailscale.com/kb/1223/funnel)

Retrieved 2026-11-28.

- Tailscale Funnel has bandwidth limits that cannot be configured.

  > Traffic sent over a Funnel is subject to non-configurable bandwidth limits.

### [Module ngx_http_limit_req_module](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)

Retrieved 2026-11-28.

- nginx limits the request rate per key, such as the client IP address.

  > The `ngx_http_limit_req_module` module (0.7.21) is used to limit the request processing rate per a defined key, in particular, the processing rate of requests coming from a single IP address.

### [mholt/caddy-ratelimit on GitHub](https://github.com/mholt/caddy-ratelimit)

Retrieved 2026-11-28.

- Caddy rate limits come from a plugin module.

  > This module implements both internal and distributed HTTP rate limiting.

### [Rate limiting rules | Cloudflare](https://developers.cloudflare.com/waf/rate-limiting-rules/)

Retrieved 2026-11-28.

- Cloudflare rate limiting rules match requests by an expression.

  > Rate limiting rules allow you to define rate limits for requests matching an expression …

### [express-rate-limit on GitHub](https://github.com/express-rate-limit/express-rate-limit)

Retrieved 2026-11-28.

- It is rate-limiting middleware for Express.

  > Basic rate-limiting middleware for Express.

- It limits repeated requests to public APIs and endpoints such as password reset.

  > Use to limit repeated requests to public APIs and/or endpoints such as password reset.

- It has a built-in memory store and supports external stores.

  > The rate limiter comes with a built-in memory store, and supports a variety of external data stores.

### [Helpers | express-rate-limit](https://express-rate-limit.mintlify.app/reference/helpers)

Retrieved 2026-12-01.

- The documented key uses the user id for signed-in users and falls back to the IP address.

  > use userID for authenticated users

  > fall back to IP address for unauthenticated users

### [Troubleshooting proxy issues | express-rate-limit](https://express-rate-limit.mintlify.app/guides/troubleshooting-proxy-issues)

Retrieved 2026-12-01.

- Behind a proxy, the request's IP address can be the proxy's address.

  > the IP address of the request might be the IP of the load balancer/reverse proxy (making the rate limiter effectively a global one and blocking all requests once the limit is reached)

### [Express behind proxies](https://expressjs.com/en/guide/behind-proxies.html)

Retrieved 2026-12-01.

- When Express trusts no proxy, the client's address is the connection's address.

  > If `false`, the app is understood as directly facing the client and the client's IP address is derived from `req.socket.remoteAddress`.

### [Rate Limit | Better Auth](https://www.better-auth.com/docs/concepts/rate-limit)

Retrieved 2026-12-01.

- Better Auth's limit is off in development by default.

  > Rate limiting is disabled in development mode by default.

- Better Auth limits sign-in with email to 3 requests in 10 seconds.

  > Is limited to 3 requests within 10 seconds
