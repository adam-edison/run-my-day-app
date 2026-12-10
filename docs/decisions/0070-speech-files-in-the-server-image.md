# DR-0070: Speech Files in the Server Image

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

The web build loads the Kokoro model, the voices, the ONNX runtime files, and kokoro-js from the server, and from no outside server (DR-0088). The fp32 model alone is 326 MB. How do the speech files reach a self-hosted server?

## Considered Options

- In the server image
- Downloaded on the server's first start

## Decision Outcome

Chosen option: "In the server image", because the server then installs and starts with no outside download.

### Consequences

- Bad, because the server image is about 330 MB larger.

## Pros and Cons of the Options

### In the server image

- Good, because the files need no outside host.

### Downloaded on the server's first start

- Good, because Immich's machine-learning container works this way: it downloads its models on first use and caches them.
- Bad, because the first start would need internet access and an outside host for the files.
- Bad, because a lost volume would download the files again.

## Assumptions

- Docker reuses an unchanged image layer with the speech files across image versions, so an update downloads those files again only when they change. Not found in official sources as of 2026-11-30.

## Sources

### [immich-machine-learning-cpu for Unraid](https://ca.unraid.net/apps/immich-machine-learning-cpu-1pb2o6r116189j)

Retrieved 2026-11-30.

- Immich's machine-learning container downloads its models on first use.

  > Models are downloaded on first use and cached.
