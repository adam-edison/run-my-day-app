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
- A request with no signed-in user counts against its IP address, through express-rate-limit's `ipKeyGenerator`. The same limit applies.
- The server uses the in-memory store while one server instance runs.
- An external store is added when a second server instance is added.

Client address:

- The server trusts the `X-Forwarded-For` header only on a request from the same machine, such as a request from Tailscale Serve. Express's `trust proxy` setting is `loopback`.
- Every other request counts against the address of its own connection.

Better Auth limits:

- Better Auth's own rate limit is on in every environment, with the in-memory store.
- Better Auth limits sign-in to 3 tries in 10 seconds from one client address.
- The `AUTHENTICATION_SIGN_UPS_PER_HOUR` setting limits sign-ups from one client address in an hour. The setting is required in each environment. Dev uses 1000 for device tests. Prd uses 10.
- Before each Better Auth request, the server writes the client address into its own header, `x-run-my-day-client-address`. The new value replaces any value that the client sent. Better Auth reads only that header.

Example: a bug in the app loops on a sync call. After 120 calls in one minute, the server answers each request with a 429 response until the minute ends.

Example: a script on the internet sends sign-up requests with a new faked `X-Forwarded-For` address on each try. The server ignores the header, because the request does not come from the same machine. The 11th sign-up in the hour gets a 429 response.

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
- A proxy on another machine, such as nginx in its own container, sends requests from an address outside loopback. Signed-out requests through that proxy share one count until the trusted proxy setting changes.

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

- The `loopback` preset covers `127.0.0.1/8` and `::1/128`.
- With `trust proxy` off, the client's address is the connection's address.

  > If `false`, the app is understood as directly facing the client and the client's IP address is derived from `req.socket.remoteAddress`.

### [Rate Limit | Better Auth](https://www.better-auth.com/docs/concepts/rate-limit)

Retrieved 2026-12-01.

- Better Auth's limit is off in development by default.

  > Rate limiting is disabled in development mode by default.

- Better Auth limits sign-in with email to 3 requests in 10 seconds.

  > Is limited to 3 requests within 10 seconds

- Better Auth reads the client address from `X-Forwarded-For` by default.

  > By default, it reads the address from the `X-Forwarded-For` header
