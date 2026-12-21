# DR-0106: Garage Behind an S3 Adapter Stores Task Images

**Status:** Accepted  
**Date:** 2026-12-18

## Context and Problem Statement

Task notes and comments can hold JPEG and PNG images of up to 20 MB. Self-hosted servers run on one computer with Docker Compose, and the hosted version runs the same setup with object storage from its provider. Where are the image files stored?

## Considered Options

- Garage in a Compose container, behind an S3 adapter
- SeaweedFS in a Compose container, behind an S3 adapter
- MinIO built from source, behind an S3 adapter
- Image bytes in PostgreSQL

## Decision Outcome

Chosen option: "Garage in a Compose container, behind an S3 adapter", because the server talks only to the S3 API, so the hosted version can switch to its provider's S3 storage by settings, and Garage is the smallest maintained S3 server with an official image.

### Consequences

- Good, because the hosted version and a self-hoster who prefers hosted S3 change settings only, not code.
- Good, because PostgreSQL keeps only each image's key, owner, and type, so the database and its dumps stay small.
- Good, because the server checks the owner before it serves an image, so the bucket stays private.
- Bad, because a single Garage node keeps one copy of each image, so the backup must also copy the images.
- Bad, because Compose runs one more container, with its own secret and volume.

## Pros and Cons of the Options

### Garage in a Compose container, behind an S3 adapter

- Good, because it implements the S3 API and publishes an official Docker image.
- Good, because it is built for small self-hosted setups and can start as one node.
- Bad, because a single node has no redundancy.
- Bad, because it lacks some S3 features, such as Object Lock, which images do not need.

### SeaweedFS in a Compose container, behind an S3 adapter

- Good, because it has more features than Garage.
- Bad, because it runs more parts and needs more setup than one small container.

### MinIO built from source, behind an S3 adapter

- Good, because it has the most guides and tools.
- Bad, because its community edition is source only and no longer maintained, so each install would build and patch its own image.

### Image bytes in PostgreSQL

- Good, because the existing database dump would back up the images with no new step.
- Bad, because the hosted version could not move the images to its provider's object storage without a code change.
- Bad, because large binary rows would make each dump and restore slower.

## Assumptions

- SeaweedFS needs more setup than Garage for one small server. Not found in official sources as of 2026-12-18.
- Large binary rows make PostgreSQL dumps and restores slower than a dump without them. Not found in official sources as of 2026-12-18.

## Sources

### [minio/minio](https://github.com/minio/minio)

Retrieved 2026-12-18.

- The MinIO community edition is source only and no longer maintained.

  > THIS REPOSITORY IS NO LONGER MAINTAINED.

  > The MinIO community edition is now distributed as source code only.

  > We will no longer provide pre-compiled binary releases for the community version.

### [MinIO Community Edition Enters Maintenance Mode, Users Look for S3-Compatible Alternatives](https://infoq.com/news/2025/12/minio-s3-api-alternatives/)

Retrieved 2026-12-18.

- MinIO takes no new features for its community edition.

  > no new features, enhancements, or pull requests will be accepted in the MinIO community edition.

- Garage targets small self-hosted setups.

  > While Garage focuses on being an S3-compatible object store for small, self-hosted, geo-distributed deployments

### [Garage](https://garagehq.deuxfleurs.fr/)

Retrieved 2026-12-18.

- Garage implements the S3 API.

  > Garage implements the Amazon S3 API and thus is already compatible with many applications.

### [Garage quick start](https://garagehq.deuxfleurs.fr/documentation/quick-start/)

Retrieved 2026-12-18.

- Garage can start as one node, and one node has no redundancy.

  > the `--single-node` flag instructs Garage to automatically configure a single-node cluster without data replication;

  > Note that this kind of deployment should not be used in production, as it provides no redundancy for your data!

### [dxflrs/garage on Docker Hub](https://hub.docker.com/r/dxflrs/garage)

Retrieved 2026-12-18.

- Garage publishes an official Docker image.

  > dxflrs/garage

### [Spaces Object Storage](https://docs.digitalocean.com/products/spaces/)

Retrieved 2026-12-18.

- The hosted provider's object storage speaks the S3 API.

  > Spaces Object Storage is an S3-compatible service for storing and serving large amounts of data.
