# DR-0059: Hosted Deployment on a DigitalOcean Droplet

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-05

## Context

The hosted version is offered later, after local hosting and self-hosting (DR-0049). It needs:

- The same server image as self-hosting, with PostgreSQL 18 (DR-0024, DR-0054).
- A public HTTPS address for the app, the API, and Google's push notifications (DR-0021). Tailscale serves only local hosting and self-hosting (DR-0025).
- Long-lived SSE connections (DR-0018).
- A daily dump, encrypted with age and kept off the server machine (DR-0027).
- One code path for every hosting option (DR-0029).

Reverse proxy facts:

- Caddy obtains and renews certificates itself and redirects HTTP to HTTPS. Its domain's DNS records must point at the server, with ports 80 and 443 open.
- Caddy sends each part of an SSE response to the client immediately. Caddy has no read timeout by default.
- Nginx buffers responses by default and closes a connection after 60 seconds without data. Certbot renews certificates as a separate scheduled task.
- Traefik reads its routing from container labels through the Docker socket. Traefik's docs warn that an attacker who takes over Traefik might reach the host.

Provider facts, from the providers' pricing pages on 2026-11-30:

| Provider        | Plan with 2 vCPU and 4 GB | Price per month | Included traffic | Object storage         |
| --------------- | ------------------------- | --------------- | ---------------- | ---------------------- |
| DigitalOcean    | Basic Droplet             | $24.00          | 4,000 GiB        | Spaces, $5 for 250 GiB |
| AWS Lightsail   | General Purpose bundle    | $24             | 4 TB             | $1 for 5 GB            |
| Akamai (Linode) | Linode 4 GB               | $24.00          | 4 TB             | $5 for 250 GB          |
| Hetzner, US     | CPX21, 3 vCPU             | €32.49          | 1 TB             | EU locations only      |

DigitalOcean's managed PostgreSQL starts at $15.15 per month, supports PostgreSQL 18, keeps point-in-time recovery for 7 days, and does not give users the `superuser` role.

Example: a hosted user opens the app at the hosted domain. Google sends a push notification to the same domain when the user's calendar changes.

## Decision

- The hosted version runs on a DigitalOcean Droplet.
- The Droplet runs the same Docker Compose setup as self-hosting: the server, PostgreSQL 18, and the database maintenance service.
- The hosted Compose setup adds a Caddy container for public HTTPS.
- Caddy proxies every request to the server container.
- PostgreSQL runs in the same container image as in self-hosting. No managed database is used.
- The daily encrypted dumps are kept in DigitalOcean Spaces.
- The operator keeps the age private key for the dumps.

Example: a request to the hosted domain reaches Caddy on port 443. Caddy passes it to the server container. An SSE response from the server reaches the browser at once, with no proxy config. At 03:00 the dump job writes an encrypted dump, and the dump is copied to Spaces.

## Alternatives Considered

A platform service with managed PostgreSQL, rejected:

- The hosted version would run differently from self-hosting, with two setups to test.
- The in-memory rate limit (DR-0040) needs one server process.

Managed PostgreSQL on DigitalOcean, rejected:

- The Compose setup and the dump job would differ from self-hosting.
- It adds $15.15 per month at the smallest size.
- Point-in-time recovery would keep every change, where dumps lose changes since the last dump. This is considered again when hosted users grow.

Nginx with Certbot, rejected:

- SSE needs buffering turned off, and a stream with no data for 60 seconds is closed.
- Certificate renewal is a separate tool.

Traefik, rejected:

- Traefik needs the Docker socket, and its docs warn that this can expose the host.

AWS Lightsail, rejected:

- It matches DigitalOcean on price, CPU, memory, disk, and traffic. DigitalOcean was chosen because the developer has used it before.

AWS EC2 and Google Cloud Compute Engine, rejected:

- Each prices the machine, the IP address, the disk, and the traffic separately. EC2 charges $0.005 per hour for a public IPv4 address.
- Their pricing pages did not show instance prices to an automated reader, so they were not compared on price.

Hetzner, rejected:

- Its US plan costs more, and its object storage is in the EU only.

## Rationale

- The same Compose setup serves every hosting option.
- Caddy handles certificates and SSE with no extra config, and needs no Docker socket.
- Dumps in Spaces are off the server machine.

## Consequences

- The operator runs PostgreSQL: version updates, disk space, and restores, through the guided scripts (DR-0055).
- Changes since the last daily dump can be lost.
- When the config reloads, Caddy closes WebSocket connections by default. Its docs do not say whether SSE streams are closed too. SSE clients reconnect.
- Prices are checked again when the hosted version is deployed.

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

### [Droplet pricing | DigitalOcean](https://www.digitalocean.com/pricing/droplets)

Retrieved 2026-11-30.

- The Basic Droplet with 2 vCPUs and 4 GiB costs $24.00 per month.

  > 4 GiB | 2 vCPUs | 4,000 GiB | 80 GiB

### [Spaces | DigitalOcean](https://www.digitalocean.com/products/spaces)

Retrieved 2026-11-30.

- Spaces starts at $5 per month.

  > Globally available starting at $5 per month for 250 GiB with 1 TiB of outbound transfer

### [PostgreSQL limits | DigitalOcean](https://docs.digitalocean.com/products/databases/postgresql/details/limits/)

Retrieved 2026-11-30.

- Managed PostgreSQL supports version 18.

  > Standard Edition supports PostgreSQL v15, v16, v17, and v18 for new clusters.

- Point-in-time recovery covers 7 days.

  > Point-in-time-recovery (PITR) is limited to the last 7 days.

- Users cannot get the `superuser` role.

  > To maintain cluster stability, users cannot access the `superuser` role.

### [Lightsail pricing | AWS](https://aws.amazon.com/lightsail/pricing/)

Retrieved 2026-11-30.

- Lightsail's plan has the same memory and CPU as the Droplet.

  > **4 GB** Memory

### [VPC pricing | AWS](https://aws.amazon.com/vpc/pricing/)

Retrieved 2026-11-30.

- EC2 charges for a public IPv4 address.

  > Hourly charge for In-use Public IPv4 Address $0.005
