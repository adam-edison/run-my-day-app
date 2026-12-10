# DR-0075: Caddy for Hosted HTTPS

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

The hosted version needs a public HTTPS address for the app, the API, and Google's push notifications (DR-0087). The server keeps long-lived SSE connections open (DR-0018). Which reverse proxy serves the hosted version's HTTPS?

## Considered Options

- Caddy
- Nginx with Certbot
- Traefik

## Decision Outcome

Chosen option: "Caddy", because Caddy handles certificates and SSE with no extra config.

### Consequences

- Bad, because Caddy needs the domain's DNS records to point at the server, with ports 80 and 443 open.
- Bad, because Caddy closes WebSocket connections when its config reloads, and its docs do not say whether SSE streams are closed too.

## Pros and Cons of the Options

### Caddy

- Good, because Caddy obtains and renews certificates itself, and redirects HTTP to HTTPS.
- Good, because Caddy sends each part of an SSE response to the client at once, and has no read timeout by default.
- Good, because Caddy needs no Docker socket.

### Nginx with Certbot

- Bad, because Nginx buffers responses by default, so SSE needs buffering turned off.
- Bad, because Nginx closes a connection after 60 seconds without data.
- Bad, because Certbot renews certificates as a separate scheduled task.

### Traefik

- Bad, because Traefik reads its routing through the Docker socket, and its docs warn that an attacker who takes over Traefik might reach the host.

## Assumptions

- SSE clients reconnect after the proxy closes a stream. Not found in official sources as of 2026-11-30.

## Sources

### [Automatic HTTPS | Caddy](https://caddyserver.com/docs/automatic-https)

Retrieved 2026-11-30.

- Caddy renews its certificates.

  > Caddy keeps all managed certificates renewed

- Caddy needs open ports 80 and 443.

  > ports 80 and 443 are open externally,

### [reverse_proxy (Caddyfile directive) | Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)

Retrieved 2026-11-30.

- Caddy has no read timeout by default.

  > read_timeout is the maximum duration to wait for the next read from the backend. Default: No timeout.

- Caddy closes WebSocket connections on a config reload.

  > By default, WebSocket connections are forcibly closed

### [Module ngx_http_proxy_module | Nginx](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)

Retrieved 2026-11-30.

- Nginx buffers responses by default.

  > proxy_buffering on;

- Nginx's read timeout is 60 seconds.

  > proxy_read_timeout 60s;

### [Docker provider | Traefik](https://doc.traefik.io/traefik/reference/install-configuration/providers/docker/)

Retrieved 2026-11-30.

- Traefik needs the Docker socket.

  > Traefik requires access to the docker socket to get its dynamic configuration.

- An attack on Traefik can reach the host.

  > If Traefik is attacked, then the attacker might get access to the underlying host.
