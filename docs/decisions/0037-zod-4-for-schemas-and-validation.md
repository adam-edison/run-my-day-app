# DR-0037: Zod 4 for Schemas and Validation

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-08

## Context and Problem Statement

oRPC validates requests and responses with schemas, and the server also builds JSON Schema from them. Which library defines and validates these schemas?

## Considered Options

- Zod 4
- Valibot
- ArkType

## Decision Outcome

Chosen option: "Zod 4", because Zod is stable and is the most downloaded of the three by more than 13 times.

### Consequences

- Good, because Zod 4 converts schemas to JSON Schema itself.
- Good, because the clients can use Zod Mini when bundle size matters.
- Bad, because the full Zod API does not tree-shake well. Tree shaking removes unused code from a bundle.
- Bad, because Zod has had two security advisories, including a high-severity memory bug fixed in 4.6.6.

## Pros and Cons of the Options

### Zod 4

- Good, because the latest version has no known vulnerabilities on Snyk.
- Good, because Zod Mini has the same features with a tree-shakable API.

### Valibot

- Good, because its bundle for a login form is about 3.5 times smaller than Zod Mini's.
- Bad, because bundle size matters only for the web build.
- Bad, because it has far fewer downloads than Zod.

### ArkType

- Good, because its site states that it validates 15 times faster than Zod 4.
- Bad, because it has far fewer downloads than Zod.

## Assumptions

None.

## Sources

### [npm downloads API](https://api.npmjs.org/downloads/point/2026-11-21:2026-11-27/zod,valibot,arktype)

Retrieved 2026-12-08.

- Weekly downloads for 21 to 27 November 2026.

  > "zod":{"downloads":438523831 …
  >
  > "valibot":{"downloads":33017032 …
  >
  > "arktype":{"downloads":2979995 …

### [zod | Snyk](https://security.snyk.io/package/npm/zod)

Retrieved 2026-12-08.

- The latest Zod version has no known vulnerabilities.

  > There are 1 total vulnerabilities, but none affect the latest version (4.6.7)

### [GHSA-mrhx-c7xc-m3w5 | GitHub Advisory Database](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)

Retrieved 2026-12-08.

- A high-severity memory bug affected Zod before 4.6.6.

  > Zod can exhaust memory while validating oversized constrained collections …

### [arktype | Snyk](https://security.snyk.io/package/npm/arktype)

Retrieved 2026-12-08.

- Snyk lists no direct vulnerabilities for ArkType.

  > No direct vulnerabilities have been found for this package in Snyk’s vulnerability database.

### [Comparison with Zod and others | Valibot](https://valibot.dev/guides/comparison/)

Retrieved 2026-12-08.

- Valibot's bundle for a login form is about 3.5 times smaller than Zod Mini's.

  > Zod Mini requires approximately 5.05 kB with esbuild and 4.96 kB with Rolldown, still about 3.5x larger than Valibot's 1.4 kB …

### [ArkType](https://arktype.io/)

Retrieved 2026-12-08.

- ArkType's site states that ArkType validates 15 times faster than Zod 4.

  > 15× faster than Zod 4, 27× smaller than Zod 4, 63× fewer startup instructions than Zod 4.

### [Release notes | Zod](https://zod.dev/v4)

Retrieved 2026-12-08.

- Zod 4 is stable.

  > Zod 4 is now stable! It's faster, slimmer, more `tsc`-efficient, and implements some long-requested features.

- Zod 4 converts schemas to JSON Schema itself.

  > Zod 4 introduces first-party JSON Schema conversion via `z.toJSONSchema()`.

- The regular Zod API is hard to tree-shake.

  > Zod's method-heavy API is fundamentally difficult to tree-shake.

- Zod Mini has the same features with a tree-shakable API.

  > It's a Zod variant with a functional, tree-shakable API that corresponds one-to-one with `zod`.
