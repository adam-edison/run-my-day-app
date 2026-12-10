# DR-0025: Tailscale Serve and Funnel for Remote Access

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05  
**Spike:** passed on 2026-11-29, tag `spike/dr-0025-tested`

## Context and Problem Statement

The phone and the laptop must reach a local or self-hosted server from outside the home network, and Google must reach the server's push webhook at a public HTTPS address (DR-0087). Browsers allow a service worker only on HTTPS or `localhost`, and push to open clients uses a long-lived SSE response (DR-0018). How do the devices and Google reach a local or self-hosted server?

## Considered Options

- Tailscale Serve for the devices, and Tailscale Funnel for the Google webhook path only
- Cloudflare Tunnel for everything
- Tailscale for the devices, and Cloudflare Tunnel for the webhook only
- A VPS with a public IP address and a normal certificate

## Decision Outcome

Chosen option: "Tailscale Serve for the devices, and Tailscale Funnel for the Google webhook path only", because the app and the API stay private to the user's devices, and only the webhook path is public.

### Consequences

- Good, because no router port is opened, and no domain is bought.
- Good, because SSE works through Tailscale Serve. In the spike, events arrived on time, with no batching and no reconnects.
- Bad, because every phone and laptop that uses a local or self-hosted server needs the Tailscale app installed and signed in.
- Bad, because Funnel is in beta. The backup calendar check (DR-0087) finds a change when a push notification is lost.
- Bad, because Funnel listens only on a few fixed ports, has bandwidth limits that cannot be changed, and uses addresses under `ts.net`. These limits fit one low-traffic webhook.

## Pros and Cons of the Options

### Tailscale Serve for the devices, and Tailscale Funnel for the Google webhook path only

- Good, because Serve shares the server with the user's other devices and provisions TLS certificates for the tailnet DNS name automatically.

### Cloudflare Tunnel for everything

- Bad, because it needs a domain on Cloudflare.
- Bad, because the whole app would be public, with sign-in and rate limiting as the only protection.
- Bad, because Cloudflare returns an error when the server sends no response for a while, so the SSE stream would need a regular heartbeat.

### Tailscale for the devices, and Cloudflare Tunnel for the webhook only

- Bad, because two tools must be installed and configured.

### A VPS with a public IP address and a normal certificate

- Bad, because it applies only to a VPS, not to a home machine.

## Assumptions

None.

## Sources

### [Tailscale Funnel](https://tailscale.com/kb/1223/funnel)

Retrieved 2026-11-27.

- Funnel is in beta.

  > Tailscale Funnel is currently in beta.

- Funnel listens only on a few fixed ports.

  > Funnel can only listen on ports `443`, `8443`, and `10000`.

- Funnel has fixed bandwidth limits.

  > Traffic sent over a Funnel is subject to non-configurable bandwidth limits.

- Funnel addresses are under the tailnet's domain.

  > Funnel can only use DNS names in your …

### [Tailscale Serve](https://tailscale.com/kb/1312/serve)

Retrieved 2026-11-27.

- Serve shares a service with the user's other devices.

  > Tailscale Serve lets you route traffic from other devices on your Tailscale network …

- Serve gets TLS certificates automatically.

  > Tailscale Serve requires that you enable HTTPS in your tailnet to automatically provision TLS certificates for your unique tailnet DNS name.

### [Error 524 | Cloudflare](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-524/)

Retrieved 2026-11-27.

- Cloudflare returns an error when the server sends no response for a while.

  > the origin did not provide an HTTP response before the default 125 seconds …

### [ServiceWorkerContainer.register() | MDN](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register)

Retrieved 2026-11-27.

- Service workers need HTTPS or localhost.

  > The `scriptURL` is not a potentially trustworthy origin, such as `localhost` or an `https` URL.
