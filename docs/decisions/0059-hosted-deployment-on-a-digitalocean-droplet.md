# DR-0059: Hosted Deployment on a DigitalOcean Droplet

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-05

## Context and Problem Statement

The hosted version comes after local hosting and self-hosting (DR-0049). It runs the self-hosting Compose setup on one virtual machine (DR-0074), and it needs object storage for its dumps. Which provider hosts the hosted version?

## Considered Options

- DigitalOcean
- AWS Lightsail
- Akamai (Linode)
- AWS EC2 or Google Cloud Compute Engine
- Hetzner

## Decision Outcome

Chosen option: "DigitalOcean", because its plan with 2 vCPUs and 4 GB costs as little as any compared plan, and the developer has used DigitalOcean before.

### Consequences

- Good, because DigitalOcean Spaces stores the encrypted dumps.
- Bad, because the prices can change before the hosted version is deployed, so they are checked again at that time.

## Pros and Cons of the Options

### DigitalOcean

- Good, because the Basic Droplet with 2 vCPUs and 4 GiB costs $24.00 per month, with 4,000 GiB of traffic.
- Good, because Spaces starts at $5 per month for 250 GiB.

### AWS Lightsail

- Good, because its General Purpose bundle matches the Droplet on price, CPU, memory, disk, and traffic: $24 per month with 4 TB.
- Good, because its object storage starts at $1 for 5 GB.
- Bad, because the developer has not used it before.

### Akamai (Linode)

- Good, because Linode 4 GB costs $24.00 per month, with 4 TB of traffic.
- Good, because its object storage starts at $5 for 250 GB.

### AWS EC2 or Google Cloud Compute Engine

- Bad, because each prices the machine, the IP address, the disk, and the traffic separately.
- Bad, because EC2 charges $0.005 per hour for a public IPv4 address.

### Hetzner

- Bad, because its US plan, CPX21 with 3 vCPUs, costs €32.49 per month, with 1 TB of traffic.
- Bad, because its object storage is in EU locations only.

## Assumptions

None.

## Sources

### [Droplet pricing | DigitalOcean](https://www.digitalocean.com/pricing/droplets)

Retrieved 2026-11-30.

- The Basic Droplet with 2 vCPUs and 4 GiB costs $24.00 per month.

  > 4 GiB | 2 vCPUs | 4,000 GiB | 80 GiB

### [Spaces | DigitalOcean](https://www.digitalocean.com/products/spaces)

Retrieved 2026-11-30.

- Spaces starts at $5 per month.

  > Globally available starting at $5 per month for 250 GiB with 1 TiB of outbound transfer

### [Lightsail pricing | AWS](https://aws.amazon.com/lightsail/pricing/)

Retrieved 2026-11-30.

- Lightsail's plan has the same memory and CPU as the Droplet.

  > **4 GB** Memory

### [VPC pricing | AWS](https://aws.amazon.com/vpc/pricing/)

Retrieved 2026-11-30.

- EC2 charges for a public IPv4 address.

  > Hourly charge for In-use Public IPv4 Address $0.005
